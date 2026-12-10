/// <reference types="@cloudflare/workers-types" />
import type { Driver, Transaction } from './lib/domain'

export interface Env {
  DB: D1Database
  ASSETS: Fetcher
}

function mapDriverRow(r: Record<string, unknown>): Driver {
  return {
    id: String(r.id),
    code: String(r.code),
    name: String(r.name),
    phone: r.phone ? String(r.phone) : undefined,
    vehicle: r.vehicle as Driver['vehicle'],
    plate: String(r.plate),
    route: r.route ? String(r.route) : undefined,
    walletAddress: String(r.wallet_address),
    example: Boolean(r.example),
    pin: r.pin ? String(r.pin) : undefined,
  }
}

function mapTxRow(r: Record<string, unknown>): Transaction {
  return {
    id: String(r.id),
    ref: String(r.ref),
    driverId: String(r.driver_id),
    driverName: String(r.driver_name),
    plate: String(r.plate),
    receiveMinor: Number(r.receive_minor),
    feeMinor: Number(r.fee_minor),
    debitMinor: Number(r.debit_minor),
    senderWallet: String(r.sender_wallet),
    status: r.status as Transaction['status'],
    failureReason: r.failure_reason ? (String(r.failure_reason) as Transaction['failureReason']) : undefined,
    createdAt: Number(r.created_at),
    simulated: true,
    example: Boolean(r.example),
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    try {
      if (url.pathname === '/api/bootstrap' && request.method === 'GET') {
        const driversRes = await env.DB.prepare('SELECT * FROM drivers ORDER BY created_at DESC').all()
        const txRes = await env.DB.prepare('SELECT * FROM transactions ORDER BY created_at DESC LIMIT 200').all()

        return Response.json({
          drivers: (driversRes.results ?? []).map(mapDriverRow),
          transactions: (txRes.results ?? []).map(mapTxRow),
        })
      }

      if (url.pathname === '/api/drivers' && request.method === 'POST') {
        const d = (await request.json()) as Driver
        await env.DB.prepare(
          `INSERT INTO drivers (id, code, name, phone, vehicle, plate, route, wallet_address, example, pin)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(code) DO UPDATE SET
             name = excluded.name,
             phone = excluded.phone,
             vehicle = excluded.vehicle,
             plate = excluded.plate,
             route = excluded.route,
             wallet_address = excluded.wallet_address,
          pin = COALESCE(excluded.pin, drivers.pin)`
        )
          .bind(d.id, d.code, d.name, d.phone ?? null, d.vehicle, d.plate, d.route ?? null, d.walletAddress, d.example ? 1 : 0, (d as any).pin ?? null)
          .run()

        return Response.json({ ok: true, driver: d }, { status: 201 })
      }

      if (url.pathname === '/api/transactions' && request.method === 'POST') {
        const tx = (await request.json()) as Transaction & { payerPhone?: string }
        await env.DB.prepare(
          `INSERT INTO transactions (
             id, ref, driver_id, driver_name, plate,
             receive_minor, fee_minor, debit_minor, sender_wallet,
             status, failure_reason, created_at, simulated, example
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
           ON CONFLICT(id) DO UPDATE SET
             status = excluded.status,
             failure_reason = excluded.failure_reason`
        )
          .bind(
            tx.id,
            tx.ref,
            tx.driverId,
            tx.driverName,
            tx.plate,
            tx.receiveMinor,
            tx.feeMinor,
            tx.debitMinor,
            tx.senderWallet,
            tx.status,
            tx.failureReason ?? null,
            tx.createdAt,
            tx.example ? 1 : 0
          )
          .run()

        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS sms_outbox (
          id TEXT PRIMARY KEY,
          tx_id TEXT NOT NULL,
          recipient_role TEXT NOT NULL,
          phone TEXT NOT NULL,
          body TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at INTEGER NOT NULL
        )`).run()

        if (tx.status === 'completed' && !tx.example) {
          const etb = (tx.receiveMinor / 100).toFixed(2)
          const nowTs = Date.now()
          const drvRow = await env.DB.prepare('SELECT phone, code FROM drivers WHERE id = ?')
            .bind(tx.driverId)
            .first<{ phone?: string; code?: string }>()
          const drvPhone = (drvRow?.phone || '').trim()
          const drvCode = drvRow?.code || tx.driverId.toUpperCase()
          if (drvPhone && drvPhone !== '+251900000000') {
            await env.DB.prepare(
              'INSERT OR IGNORE INTO sms_outbox (id, tx_id, recipient_role, phone, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            ).bind(
              `${tx.id}-driver`,
              tx.id,
              'driver',
              drvPhone,
              `TaxiPay: Payment received ${etb} ETB for ${tx.driverName} (${drvCode}). Ref: ${tx.ref}`,
              'pending',
              nowTs
            ).run()
          }
          const paxPhone = (tx.payerPhone || '').trim()
          if (paxPhone) {
            await env.DB.prepare(
              'INSERT OR IGNORE INTO sms_outbox (id, tx_id, recipient_role, phone, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            ).bind(
              `${tx.id}-passenger`,
              tx.id,
              'passenger',
              paxPhone,
              `TaxiPay: Payment sent ${etb} ETB to ${tx.driverName} (${tx.plate}). Ref: ${tx.ref}`,
              'pending',
              nowTs
            ).run()
          }
        }

        return Response.json({ ok: true, transaction: tx }, { status: 201 })
      }

      if (url.pathname === '/api/driver-otp' && request.method === 'POST') {
        const body = (await request.json()) as { phone?: string; code?: string; name?: string }
        const phone = (body.phone || '').trim()
        const code = (body.code || '').trim()
        if (!phone || !code) {
          return Response.json({ ok: false, error: 'Missing phone or OTP code' }, { status: 400 })
        }
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS sms_outbox (
          id TEXT PRIMARY KEY,
          tx_id TEXT NOT NULL,
          recipient_role TEXT NOT NULL,
          phone TEXT NOT NULL,
          body TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at INTEGER NOT NULL
        )`).run()
        const otpId = `otp-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`
        await env.DB.prepare(
          'INSERT INTO sms_outbox (id, tx_id, recipient_role, phone, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(
          otpId,
          otpId,
          'driver_otp',
          phone,
          `TaxiPay Driver Verification OTP: ${code}. Enter this code to activate SMS payment alerts.`,
          'pending',
          Date.now()
        ).run()
        return Response.json({ ok: true })
      }

      if (url.pathname === '/api/sms-outbox' && request.method === 'GET') {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS sms_outbox (
          id TEXT PRIMARY KEY,
          tx_id TEXT NOT NULL,
          recipient_role TEXT NOT NULL,
          phone TEXT NOT NULL,
          body TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          created_at INTEGER NOT NULL
        )`).run()
        const { results } = await env.DB.prepare(
          "SELECT id, tx_id, recipient_role, phone, body, created_at FROM sms_outbox WHERE status = 'pending' ORDER BY created_at ASC LIMIT 20"
        ).all()
        return Response.json({ ok: true, messages: results || [] })
      }

      if (url.pathname === '/api/sms-outbox/ack' && request.method === 'POST') {
        const body = (await request.json()) as { id?: string }
        if (body.id) {
          await env.DB.prepare("UPDATE sms_outbox SET status = 'sent' WHERE id = ?").bind(body.id).run()
        }
        return Response.json({ ok: true })
      }

      return env.ASSETS.fetch(request)
    } catch (err) {
      return Response.json({ error: (err as Error).message }, { status: 500 })
    }
  },
}
