import { useEffect, useSyncExternalStore } from 'react'

import { findPlace, PLACES } from '@/lib/places'
import { getSavedPlace, setSavedPlace } from '@/services/storage'

export type GpsProblem = 'denied' | 'unavailable' | 'unsupported'

interface Coords {
  lat: number
  lng: number
}

interface PlaceState {
  /** False until the remembered place (or an already allowed device location) is known. */
  ready: boolean
  slug: string
  /** Device location, kept in memory only; set while it is the chosen place. */
  coords: Coords | null
  requesting: boolean
  problem: GpsProblem | null
}

// Shared by Home and Nearby, so choosing a place on one page applies to the other.
const INITIAL: PlaceState = { ready: false, slug: PLACES[0].slug, coords: null, requesting: false, problem: null }
let state = INITIAL
let started = false
const listeners = new Set<() => void>()

function set(patch: Partial<PlaceState>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function locate(timeout: number): Promise<Coords | GpsProblem> {
  if (!('geolocation' in navigator)) return Promise.resolve('unsupported')
  return new Promise((resolve) =>
    navigator.geolocation.getCurrentPosition(
      // Three decimals (about 100 m) are enough to sort by distance.
      ({ coords }) => resolve({ lat: +coords.latitude.toFixed(3), lng: +coords.longitude.toFixed(3) }),
      (err) => resolve(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout, maximumAge: 300_000 }
    )
  )
}

async function start(urlSlug?: string) {
  if (started) return
  started = true
  const city = findPlace(getSavedPlace()) ?? findPlace(urlSlug)
  if (city) return set({ ready: true, slug: city.slug })

  // Uses the device location only if it was allowed before: a page never opens with a permission prompt.
  const permission = await navigator.permissions?.query({ name: 'geolocation' }).catch(() => null)
  const found = permission?.state === 'granted' ? await locate(4000) : null
  // The visitor may have picked a town meanwhile.
  if (!state.ready) set({ ready: true, coords: found && typeof found === 'object' ? found : null })
}

function choosePlace(slug: string) {
  setSavedPlace(slug)
  set({ ready: true, slug, coords: null, requesting: false, problem: null })
}

/** Asks for the device location. Resolves to false (with `problem` set) when there is none. */
async function requestDevice(): Promise<boolean> {
  set({ requesting: true, problem: null })
  const found = await locate(10_000)
  // A town picked while waiting wins.
  if (!state.requesting) return false
  if (typeof found === 'string') {
    set({ requesting: false, problem: found })
    return false
  }
  setSavedPlace('gps')
  set({ ready: true, requesting: false, coords: found })
  return true
}

/** Where to look for nearby offers. A town in the page address wins over the remembered place. */
export function usePlace(urlSlug?: string) {
  const s = useSyncExternalStore(subscribe, () => state, () => INITIAL)
  useEffect(() => {
    void start(urlSlug)
  }, [urlSlug])

  const urlCity = findPlace(urlSlug)
  const city = urlCity ?? (s.coords ? null : findPlace(s.slug)!)
  const { lat, lng } = city ?? s.coords!
  return {
    ready: !!urlCity || s.ready,
    /** Null while the device location is used. */
    city,
    lat,
    lng,
    requesting: s.requesting,
    problem: s.problem,
    choosePlace,
    locateDevice: requestDevice,
  }
}
