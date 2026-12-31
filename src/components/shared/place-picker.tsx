'use client'

import { Check, ChevronDown, Crosshair } from 'lucide-react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useI18n } from '@/i18n'
import { PLACES, type Place } from '@/lib/places'

interface PlacePickerProps {
  /** Null while the device location is used. */
  city: Place | null
  /** False while the place is not known yet. */
  ready: boolean
  onChoose: (slug: string) => void
  onLocate: () => void
}

/** "Offers near [Kandy v]": a heading line whose place opens the list of towns. */
export function PlaceHeading({ city, ready, onChoose, onLocate }: PlacePickerProps) {
  const { t, lang } = useI18n()
  const name = city ? city[lang] : t('nearby.yourLocation')
  // The place comes first in Sinhala and Tamil, so the words around it depend on the language.
  const [before, after] = t('nearby.near', { place: '|' }).split('|')

  return (
    <>
      {before}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          disabled={!ready}
          title={t('nearby.changePlace')}
          className="inline-flex max-w-full cursor-pointer items-center gap-1 border-b-2 border-primary/30 text-left text-primary transition-colors hover:border-primary disabled:opacity-50"
        >
          {ready ? name : '…'}
          <ChevronDown className="size-[0.8em] shrink-0" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" collisionPadding={12} className="max-h-96 w-80 rounded-xl p-1.5">
          <DropdownMenuItem onSelect={onLocate} className="rounded-md py-2.5 font-semibold text-primary">
            <Crosshair className="text-primary" aria-hidden="true" />
            {t('nearby.gps')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">{t('nearby.or')}</DropdownMenuLabel>
          <div className="grid grid-cols-2">
            {PLACES.map((p) => (
              <DropdownMenuItem key={p.slug} onSelect={() => onChoose(p.slug)} className="rounded-md py-2">
                <span className="min-w-0 flex-1">{p[lang]}</span>
                {p.slug === city?.slug ? <Check className="text-primary" aria-hidden="true" /> : null}
              </DropdownMenuItem>
            ))}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      {after}
    </>
  )
}
