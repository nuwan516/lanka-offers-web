export function resolveImageUrl(value?: string | null, apiBase = ''): string | null {
  if (!value?.trim()) return null
  const source = value.trim()
  try {
    if (/^https?:\/\//i.test(source)) {
      const url = new URL(source)
      return url.username || url.password ? null : source
    }
    if (/^[a-z][a-z\d+.-]*:/i.test(source) || source.startsWith('//') || source.includes('\\')) return null
    const sameOrigin = 'https://same-origin.invalid'
    const base = new URL(`${apiBase.replace(/\/+$/, '')}/`, sameOrigin)
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) return null
    const resolved = new URL(source, base)
    return resolved.origin === sameOrigin
      ? `${resolved.pathname}${resolved.search}${resolved.hash}`
      : resolved.toString()
  } catch {
    return null
  }
}
