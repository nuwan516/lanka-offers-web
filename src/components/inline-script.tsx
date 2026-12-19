/**
 * Server-rendered inline script (see the Next.js "prevent flash before
 * hydration" guide). Rendered as text/plain on the client so React does not
 * warn about a <script> in client output; suppressHydrationWarning covers the
 * type mismatch.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
