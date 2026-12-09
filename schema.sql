CREATE TABLE IF NOT EXISTS drivers (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  vehicle TEXT NOT NULL CHECK (vehicle IN ('minibus', 'bajaj')),
  plate TEXT NOT NULL,
  route TEXT,
  wallet_address TEXT NOT NULL,
  example INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY,
  ref TEXT UNIQUE NOT NULL,
  driver_id TEXT NOT NULL,
  driver_name TEXT NOT NULL,
  plate TEXT NOT NULL,
  receive_minor INTEGER NOT NULL,
  fee_minor INTEGER NOT NULL,
  debit_minor INTEGER NOT NULL,
  sender_wallet TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  failure_reason TEXT,
  created_at INTEGER NOT NULL,
  simulated INTEGER NOT NULL DEFAULT 1,
  example INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (driver_id) REFERENCES drivers(id)
);

INSERT OR IGNORE INTO drivers (id, code, name, vehicle, plate, route, wallet_address, example)
VALUES
  ('taxi-0142', 'TX-0142', 'Abebe Kebede', 'minibus', '3-A 01422', 'Merkato – Jimma University', 'https://wallet.example/taxi-0142', 1),
  ('taxi-0219', 'TX-0219', 'Chaltu Gemechu', 'bajaj', '3-B 20519', 'Hermata – Ajip', 'https://wallet.example/taxi-0219', 1);
