import type { Metadata } from 'next'
import { BankLandingPage } from '@/views/bank-landing-page'
import { buildPageMetadata } from '@/lib/seo'
import { getBankName, BANKS } from '@/lib/banks'

export function generateStaticParams() {
  return BANKS.map((b) => ({ code: b.code }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>
}): Promise<Metadata> {
  const { code } = await params
  const name = getBankName(code) || code
  return buildPageMetadata({
    title: `${name} card offers`,
    description: `Browse current credit and debit card offers from ${name} across Sri Lanka on Lanka Offers.`,
    path: `/banks/${encodeURIComponent(code.toLowerCase())}`,
  })
}

export default async function Page({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  return <BankLandingPage code={code} />
}
