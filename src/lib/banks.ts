/**
 * Canonical bank identifiers supported by the Lanka Offers ingestion engine.
 * The public API returns the lowercase `code` on offers (`bank: "hnb"`);
 * display names come from here so cards never show a raw code.
 */
export interface BankInfo {
  code: string
  name: string
  short: string
}

export const BANKS: readonly BankInfo[] = [
  { code: 'hnb', name: 'Hatton National Bank', short: 'HNB' },
  { code: 'boc', name: 'Bank of Ceylon', short: 'BOC' },
  { code: 'peoples', name: "People's Bank", short: 'PB' },
  { code: 'nsb', name: 'National Savings Bank', short: 'NSB' },
  { code: 'sampath', name: 'Sampath Bank', short: 'SB' },
  { code: 'seylan', name: 'Seylan Bank', short: 'SYL' },
  { code: 'ndb', name: 'NDB Bank', short: 'NDB' },
  { code: 'dfcc', name: 'DFCC Bank', short: 'DFCC' },
  { code: 'pabc', name: 'Pan Asia Bank', short: 'PABC' },
  { code: 'combank', name: 'Commercial Bank', short: 'ComBank' },
]

const BY_CODE = new Map(BANKS.map((b) => [b.code, b]))

/** Dead / unusable remote logo hosts (Clearbit logo API is gone). */
const UNUSABLE_LOGO_HOST = /clearbit\.com/i

export function getBankInfo(codeOrName?: string | null): BankInfo | null {
  if (!codeOrName) return null
  const key = codeOrName.trim().toLowerCase()
  return BY_CODE.get(key) ?? BANKS.find((b) => b.name.toLowerCase() === key) ?? null
}

export function getBankName(codeOrName?: string | null): string {
  if (!codeOrName) return ''
  return getBankInfo(codeOrName)?.name ?? codeOrName
}

/** Bundled favicon-sized mark under `/public/banks/{code}.png`. */
export function getLocalBankLogoSrc(codeOrName?: string | null): string | null {
  const info = getBankInfo(codeOrName)
  return info ? `/banks/${info.code}.png` : null
}

/** Prefer a usable remote URL; otherwise the bundled bank mark. */
export function resolveBankLogoSrc(
  codeOrName?: string | null,
  remoteUrl?: string | null
): string | null {
  if (isUsableLogoUrl(remoteUrl)) return remoteUrl!.trim()
  return getLocalBankLogoSrc(codeOrName)
}

export function isUsableLogoUrl(url?: string | null): boolean {
  const trimmed = url?.trim()
  if (!trimmed) return false
  if (UNUSABLE_LOGO_HOST.test(trimmed)) return false
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')
}

/** Stable 0–7 tint for a monogram. Not an official bank colour. */
export function bankTone(codeOrName?: string | null): number {
  const key = (getBankInfo(codeOrName)?.code ?? codeOrName ?? '').toLowerCase()
  let n = 0
  for (const ch of key) n = (n + ch.charCodeAt(0)) % 8
  return n
}
