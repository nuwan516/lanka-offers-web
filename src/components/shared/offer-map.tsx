'use client'

import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import { env } from '@/config/env'
import { useI18n } from '@/i18n'
import {
  getConfirmedBranches,
  getDiscountPresentation,
  getMerchantName,
  getZeroInterestMonths,
  haversineDistance,
} from '@/lib/offers'
import { cn } from '@/lib/utils'
import type { Offer } from '@/types'

interface OfferMapProps {
  offers: Offer[]
  userLocation: { lat: number; lng: number }
  /** Branches further away than this belong to a nearby offer but are not nearby themselves. */
  radiusKm: number
  className?: string
  selectedOfferId?: string | null
  /** Offer whose nearest branch the map moves to (chosen in the list, not on the map). */
  focusOfferId?: string | null
  /** Marked without moving the map, e.g. while the pointer is on its list row. */
  hoveredOfferId?: string | null
  /** Every offer at the pin that was pressed. */
  onSelect: (offerIds: string[]) => void
}

interface Point {
  offer: Offer
  at: L.LatLng
}

const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
/** Pins closer together than this on screen are drawn as one, with a count. */
const MERGE_PX = 46

/** Points that would overlap at this zoom, gathered into one pin each. */
function groupPoints(map: L.Map, points: Point[]): Point[][] {
  const groups: Array<{ px: L.Point; points: Point[] }> = []
  for (const point of points) {
    const px = map.project(point.at, map.getZoom())
    const near = groups.find((g) => g.px.distanceTo(px) < MERGE_PX)
    if (near) near.points.push(point)
    else groups.push({ px, points: [point] })
  }
  return groups.map((g) => g.points)
}

/** True when zooming in can never separate these offers (same building). */
const samePlace = (points: Point[]) => points.every((p) => p.at.distanceTo(points[0].at) < 25)

function pinText(offer: Offer): string {
  const discount = getDiscountPresentation(offer)
  if (discount) return discount.value
  return getZeroInterestMonths(offer).length > 0 ? '0%' : ''
}

export function OfferMap({
  offers,
  userLocation,
  radiusKm,
  className,
  selectedOfferId,
  focusOfferId,
  hoveredOfferId,
  onSelect,
}: OfferMapProps) {
  const { t } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const pinsRef = useRef<Array<{ ids: string[]; marker: L.Marker }>>([])
  const onSelectRef = useRef(onSelect)
  const focusRef = useRef(() => {})
  useEffect(() => {
    onSelectRef.current = onSelect
  })
  const { lat, lng } = userLocation

  const points = useMemo<Point[]>(
    () =>
      offers.flatMap((offer) =>
        getConfirmedBranches(offer)
          .filter((b) => haversineDistance(lat, lng, b.lat, b.lng) <= radiusKm * 1.1)
          .map((b) => ({ offer, at: L.latLng(b.lat, b.lng) }))
          .sort((a, b) => a.at.distanceTo([lat, lng]) - b.at.distanceTo([lat, lng]))
      ),
    [offers, lat, lng, radiusKm]
  )

  useEffect(() => {
    const map = L.map(containerRef.current!, { zoomControl: false }).setView([lat, lng], 13)
    L.control.zoom({ position: 'topright' }).addTo(map)
    L.tileLayer(env.mapTileUrl, { attribution: TILE_ATTR, maxZoom: 19 }).addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
    }
    // The map is created once; the effects below move it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current!
    const marker = L.marker([lat, lng], {
      icon: L.divIcon({ html: '<span class="user-pin"></span>', className: '', iconSize: [14, 14] }),
      interactive: false,
    }).addTo(map)
    return () => {
      marker.remove()
    }
  }, [lat, lng])

  // A new place, radius or search shows every pin; selecting one does not reset the view.
  useEffect(() => {
    const map = mapRef.current!
    const fit = () => {
      if (!map.getSize().x) return
      const bounds = L.latLngBounds([[lat, lng]])
      points.forEach((p) => bounds.extend(p.at))
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15 })
    }
    fit()
    // On phones the map starts hidden behind the list, so it has no size until it is opened.
    let wasHidden = !map.getSize().x
    const observer = new ResizeObserver(() => {
      map.invalidateSize()
      if (wasHidden) {
        fit()
        focusRef.current()
      }
      wasHidden = !map.getSize().x
    })
    observer.observe(map.getContainer())
    return () => observer.disconnect()
  }, [points, lat, lng])

  useEffect(() => {
    const map = mapRef.current!
    const draw = () => {
      pinsRef.current.forEach((p) => p.marker.remove())
      pinsRef.current = groupPoints(map, points).map((group) => {
        const ids = [...new Set(group.map((p) => p.offer.id))]
        const single = ids.length === 1
        const text = single ? pinText(group[0].offer) : String(ids.length)
        const label = single ? getMerchantName(group[0].offer) : t('nearby.cluster', { count: ids.length })
        const kind = single ? 'offer-pin' : 'offer-cluster'
        const active = selectedOfferId != null && ids.includes(selectedOfferId)
        const marker = L.marker(group[0].at, {
          // Values are numbers or percentages; the merchant name only reaches the title attribute.
          icon: L.divIcon({
            className: cn('offer-marker', active && 'is-active'),
            html: `<span class="${kind}">${text}</span>`,
            iconSize: [0, 0],
          }),
          title: label,
          zIndexOffset: active ? 1000 : 0,
        })
        marker.on('click', () => {
          if (single || samePlace(group)) onSelectRef.current(ids)
          else map.fitBounds(L.latLngBounds(group.map((p) => p.at)), { padding: [64, 64], maxZoom: 18 })
        })
        marker.addTo(map)
        return { ids, marker }
      })
    }
    draw()
    map.on('zoomend', draw)
    return () => {
      map.off('zoomend', draw)
    }
  }, [points, selectedOfferId, t])

  useEffect(() => {
    focusRef.current = () => {
      const map = mapRef.current!
      // Points of one offer are nearest first.
      const target = points.find((p) => p.offer.id === focusOfferId)
      if (!target || !map.getSize().x) return
      const group = groupPoints(map, points).find((g) => g.includes(target))!
      map.setView(target.at, Math.max(map.getZoom(), samePlace(group) ? 15 : 17))
    }
    focusRef.current()
  }, [focusOfferId, points])

  useEffect(() => {
    for (const { ids, marker } of pinsRef.current) {
      marker.getElement()?.classList.toggle('is-hovered', hoveredOfferId != null && ids.includes(hoveredOfferId))
    }
  }, [hoveredOfferId])

  return (
    <div
      ref={containerRef}
      // `offer-map` scopes the theme overrides for Leaflet's own stylesheet in globals.css.
      className={cn('offer-map', className)}
      role="region"
      aria-label={t('nearby.mapLabel')}
    />
  )
}
