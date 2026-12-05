/** URL-safe slug for category landing pages. */
export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function categoryFromSlug(slug: string, catalog: string[]): string | null {
  const key = slugify(slug)
  const hit = catalog.find((c) => slugify(c) === key)
  if (hit) return hit
  // Soft fallback: hyphens → spaces (API uses ILIKE).
  const guessed = slug.replace(/-/g, ' ').trim()
  return guessed || null
}
