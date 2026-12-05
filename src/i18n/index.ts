import { useSyncExternalStore } from 'react'
import { am } from './am'
import { en, type Dict } from './en'
import { om } from './om'

export type Lang = 'en' | 'om' | 'am'
export const LANGS: Lang[] = ['en', 'om', 'am']
export const DICTS: Record<Lang, Dict> = { en, om, am }

const KEY = 'taxipay:lang'
const listeners = new Set<() => void>()

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY) as Lang | null
    if (saved && LANGS.includes(saved)) return saved
  } catch {
    /* ignore */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : 'en'
  return nav === 'am' ? 'am' : nav === 'om' ? 'om' : 'en'
}

let lang: Lang = typeof window === 'undefined' ? 'en' : initial()

function apply() {
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}
apply()

export function setLang(next: Lang) {
  lang = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* ignore */
  }
  apply()
  listeners.forEach((l) => l())
}

export function useLang(): Lang {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => lang, () => 'en')
}

export function useT(): Dict {
  return DICTS[useLang()]
}

/** Fill "{name}" placeholders. */
export function fmt(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in values ? String(values[k]) : `{${k}}`))
}

/** Locale for dates/times; Amharic uses the Gregorian calendar here to match receipts from wallets. */
export const locale = (l: Lang) => (l === 'am' ? 'am-ET' : l === 'om' ? 'om-ET' : 'en-GB')
