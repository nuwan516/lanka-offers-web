import { apiFetch, ApiError } from './client'
import type {
  PublicBanner,
  PublicSiteEffect,
  PublicSubmitOfferPrompt,
  BannerPlacement,
} from '@/types'

export interface BannersResponse {
  items: PublicBanner[]
  total: number
}

/**
 * Active seasonal banners from the public consumer API.
 * Fail soft: empty list when unavailable (Stage 1 quiet / API down).
 */
export async function fetchBanners(
  placement?: BannerPlacement,
  signal?: AbortSignal
): Promise<PublicBanner[]> {
  try {
    const result = await apiFetch<BannersResponse>('/api/banners/active', {
      params: { placement: placement ?? 'homepage-hero' },
      signal,
      timeoutMs: 8_000,
    })
    const items = result?.items ?? []
    return [...items].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return []
    if (signal?.aborted) throw err
    return []
  }
}

/**
 * Traction-gated “submit an offer” prompt. Fail soft to `show: false`.
 */
export async function fetchSubmitOfferPrompt(signal?: AbortSignal): Promise<PublicSubmitOfferPrompt> {
  const hidden: PublicSubmitOfferPrompt = {
    show: false,
    title: '',
    body: '',
    ctaText: '',
    ctaUrl: '',
    cooldownDays: null,
    mode: 'feedback',
    questions: [],
  }
  try {
    return await apiFetch<PublicSubmitOfferPrompt>('/api/submit-offer-prompt', {
      signal,
      timeoutMs: 8_000,
    })
  } catch (err) {
    if (signal?.aborted) throw err
    return hidden
  }
}

/** Anonymous in-app feedback answers from the vote / feedback drawer. */
export async function submitFeedback(input: {
  answers: Record<string, string>
  source?: string
  locale?: string
}): Promise<{ id: string }> {
  return apiFetch<{ id: string }>('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    timeoutMs: 10_000,
  })
}

const HIDDEN_SITE_EFFECT: PublicSiteEffect = {
  show: false,
  effectType: 'none',
  intensity: 'medium',
  scope: 'homepage',
  label: null,
}

/**
 * Admin-driven seasonal overlay preset. Fail soft to show: false.
 */
export async function fetchSiteEffects(signal?: AbortSignal): Promise<PublicSiteEffect> {
  try {
    return await apiFetch<PublicSiteEffect>('/api/site-effects', {
      signal,
      timeoutMs: 8_000,
    })
  } catch (err) {
    if (signal?.aborted) throw err
    return HIDDEN_SITE_EFFECT
  }
}
