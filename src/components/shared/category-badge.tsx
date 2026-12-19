'use client'

import Link from 'next/link'
import {
  Fuel,
  Gem,
  Globe,
  GraduationCap,
  HeartPulse,
  Home,
  Hotel,
  Laptop,
  LayoutGrid,
  Percent,
  Plane,
  ShoppingBag,
  ShoppingCart,
  Tag,
  Ticket,
  Utensils,
  type LucideIcon,
} from 'lucide-react'

import { slugify } from '@/lib/slugs'
import { cn } from '@/lib/utils'

export interface CategoryMeta {
  icon: LucideIcon
  /** Tailwind text color class for the SVG icon */
  iconClass: string
  /** Soft tinted background for pills/cards */
  softBgClass: string
  /** Accent ring/border tint on hover */
  hoverBorderClass: string
}

const CATEGORY_RULES: Array<{ test: RegExp; meta: CategoryMeta }> = [
  {
    test: /dining|food|restaurant|cafe|coffee|bakery|eat|beverage|buffet/i,
    meta: {
      icon: Utensils,
      iconClass: 'text-emerald-600 dark:text-emerald-400',
      softBgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
      hoverBorderClass: 'hover:border-emerald-300 dark:hover:border-emerald-700',
    },
  },
  {
    test: /shop|fashion|cloth|apparel|retail|lifestyle|department|footwear|shoe/i,
    meta: {
      icon: ShoppingBag,
      iconClass: 'text-[#c8102e] dark:text-rose-400',
      softBgClass: 'bg-rose-50 dark:bg-rose-950/50',
      hoverBorderClass: 'hover:border-rose-300 dark:hover:border-rose-700',
    },
  },
  {
    test: /travel|flight|airline|tour|holiday|aviation|transport|taxi|ride/i,
    meta: {
      icon: Plane,
      iconClass: 'text-sky-600 dark:text-sky-400',
      softBgClass: 'bg-sky-50 dark:bg-sky-950/50',
      hoverBorderClass: 'hover:border-sky-300 dark:hover:border-sky-700',
    },
  },
  {
    test: /hotel|resort|stay|villa|leisure|hospitality|bungalow|lodge/i,
    meta: {
      icon: Hotel,
      iconClass: 'text-indigo-600 dark:text-indigo-400',
      softBgClass: 'bg-indigo-50 dark:bg-indigo-950/50',
      hoverBorderClass: 'hover:border-indigo-300 dark:hover:border-indigo-700',
    },
  },
  {
    test: /supermarket|grocer|mart|fresh|provision|hypermarket/i,
    meta: {
      icon: ShoppingCart,
      iconClass: 'text-green-600 dark:text-green-400',
      softBgClass: 'bg-green-50 dark:bg-green-950/50',
      hoverBorderClass: 'hover:border-green-300 dark:hover:border-green-700',
    },
  },
  {
    test: /fuel|petrol|auto|vehicle|car|motor|tyre|tire|service station/i,
    meta: {
      icon: Fuel,
      iconClass: 'text-orange-600 dark:text-orange-400',
      softBgClass: 'bg-orange-50 dark:bg-orange-950/50',
      hoverBorderClass: 'hover:border-orange-300 dark:hover:border-orange-700',
    },
  },
  {
    test: /cashback|reward|point|installment|bill|utilit|insurance|finance/i,
    meta: {
      icon: Percent,
      iconClass: 'text-violet-600 dark:text-violet-400',
      softBgClass: 'bg-violet-50 dark:bg-violet-950/50',
      hoverBorderClass: 'hover:border-violet-300 dark:hover:border-violet-700',
    },
  },
  {
    test: /health|hospital|pharmacy|medical|wellness|spa|beauty|salon|optic|dental|clinic/i,
    meta: {
      icon: HeartPulse,
      iconClass: 'text-pink-600 dark:text-pink-400',
      softBgClass: 'bg-pink-50 dark:bg-pink-950/50',
      hoverBorderClass: 'hover:border-pink-300 dark:hover:border-pink-700',
    },
  },
  {
    test: /electronic|tech|mobile|phone|computer|laptop|appliance|gadget|it\b/i,
    meta: {
      icon: Laptop,
      iconClass: 'text-blue-600 dark:text-blue-400',
      softBgClass: 'bg-blue-50 dark:bg-blue-950/50',
      hoverBorderClass: 'hover:border-blue-300 dark:hover:border-blue-700',
    },
  },
  {
    test: /online|e-?commerce|digital|web|app|delivery/i,
    meta: {
      icon: Globe,
      iconClass: 'text-cyan-600 dark:text-cyan-400',
      softBgClass: 'bg-cyan-50 dark:bg-cyan-950/50',
      hoverBorderClass: 'hover:border-cyan-300 dark:hover:border-cyan-700',
    },
  },
  {
    test: /home|furniture|living|decor|hardware|garden|kitchen/i,
    meta: {
      icon: Home,
      iconClass: 'text-amber-600 dark:text-amber-400',
      softBgClass: 'bg-amber-50 dark:bg-amber-950/50',
      hoverBorderClass: 'hover:border-amber-300 dark:hover:border-amber-700',
    },
  },
  {
    test: /jewel|gem|watch|gold|luxury/i,
    meta: {
      icon: Gem,
      iconClass: 'text-yellow-600 dark:text-yellow-400',
      softBgClass: 'bg-yellow-50 dark:bg-yellow-950/50',
      hoverBorderClass: 'hover:border-yellow-300 dark:hover:border-yellow-700',
    },
  },
  {
    test: /education|book|stationery|school|course|tuition|academy/i,
    meta: {
      icon: GraduationCap,
      iconClass: 'text-teal-600 dark:text-teal-400',
      softBgClass: 'bg-teal-50 dark:bg-teal-950/50',
      hoverBorderClass: 'hover:border-teal-300 dark:hover:border-teal-700',
    },
  },
  {
    test: /entertainment|cinema|movie|sport|gym|fitness|club|event|ticket/i,
    meta: {
      icon: Ticket,
      iconClass: 'text-fuchsia-600 dark:text-fuchsia-400',
      softBgClass: 'bg-fuchsia-50 dark:bg-fuchsia-950/50',
      hoverBorderClass: 'hover:border-fuchsia-300 dark:hover:border-fuchsia-700',
    },
  },
]

const DEFAULT_META: CategoryMeta = {
  icon: Tag,
  iconClass: 'text-primary',
  softBgClass: 'bg-primary-soft',
  hoverBorderClass: 'hover:border-primary/40',
}

export function getCategoryMeta(category: string): CategoryMeta {
  const normalized = category.trim()
  for (const rule of CATEGORY_RULES) {
    if (rule.test.test(normalized)) return rule.meta
  }
  return DEFAULT_META
}

/**
 * Circular white SVG badge used inside the homepage hero banner.
 */
export function HeroCategoryBadge({
  category,
  href,
  label,
  isMore = false,
}: {
  category: string
  href?: string
  label?: string
  isMore?: boolean
}) {
  const meta = getCategoryMeta(category)
  const Icon = isMore ? LayoutGrid : meta.icon
  const target = href ?? `/categories/${slugify(category)}`
  const displayLabel = label ?? category

  return (
    <Link
      href={target}
      className="group flex w-[4.5rem] shrink-0 flex-col items-center gap-1.5 text-center sm:w-[5.25rem]"
    >
      <span
        className={cn(
          'flex size-12 items-center justify-center rounded-full bg-white shadow-md ring-2 ring-white/25 transition-all duration-200 group-hover:-translate-y-1 group-hover:scale-105 group-hover:shadow-lg sm:size-14',
          isMore ? 'text-slate-600' : meta.iconClass
        )}
      >
        <Icon className="size-5 sm:size-6" strokeWidth={2.1} aria-hidden="true" />
      </span>
      <span className="line-clamp-1 max-w-full text-[11px] font-semibold text-white drop-shadow-sm sm:text-xs">
        {displayLabel}
      </span>
    </Link>
  )
}

/**
 * Compact category badge with colored SVG icon (for offer cards and filter strips).
 */
export function CategoryPillBadge({
  category,
  className,
}: {
  category: string
  className?: string
}) {
  const meta = getCategoryMeta(category)
  const Icon = meta.icon

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-card/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm backdrop-blur-sm',
        className
      )}
    >
      <Icon className={cn('size-3.5 shrink-0', meta.iconClass)} aria-hidden="true" />
      <span className="truncate">{category}</span>
    </span>
  )
}

/**
 * Category card with soft tinted SVG icon tile (for Homepage "Browse by category").
 */
export function CategoryGridCard({ category }: { category: string }) {
  const meta = getCategoryMeta(category)
  const Icon = meta.icon

  return (
    <Link
      href={`/categories/${slugify(category)}`}
      className={cn(
        'group flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-3.5 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-elevated',
        meta.hoverBorderClass
      )}
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105',
          meta.softBgClass,
          meta.iconClass
        )}
      >
        <Icon className="size-5" strokeWidth={2.1} aria-hidden="true" />
      </span>
      <span className="min-w-0 truncate text-sm font-semibold text-foreground group-hover:text-primary">
        {category}
      </span>
    </Link>
  )
}
