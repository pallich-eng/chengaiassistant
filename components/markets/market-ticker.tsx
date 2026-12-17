'use client'

import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Droplet, TrendingUp } from 'lucide-react'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'
import { MARKETS, type MarketQuote, type MarketsResponse } from '@/lib/markets'

const REFRESH_MS = 15 * 60 * 1000

const NAMES: Record<MarketQuote['id'], { name: string; hint: string }> = {
  brent: { name: 'Brent oil', hint: 'USD per barrel' },
  sp500: { name: 'S&P 500', hint: '500 largest US companies' },
  dow: { name: 'Dow Jones', hint: '30 major US companies' },
}

function formatPrice(value: number, id: MarketQuote['id'], locale: string): string {
  const unit = MARKETS.find((m) => m.id === id)?.unit
  return unit === 'usd'
    ? `$${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : value.toLocaleString(locale, { maximumFractionDigits: 0 })
}

function Sparkline({ values, up }: { values: number[]; up: boolean }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values
    .map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(1)},${(28 - ((v - min) / span) * 26).toFixed(1)}`)
    .join(' ')
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-8 w-20 shrink-0" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        strokeWidth="1.6"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        className={up ? 'stroke-status-done' : 'stroke-status-attention'}
      />
    </svg>
  )
}

function QuoteCard({ quote, locale }: { quote: MarketQuote; locale: string }) {
  const { language } = usePreferences()
  const { name, hint } = NAMES[quote.id]
  const up = (quote.changePct ?? 0) >= 0
  const span = quote.yearHigh - quote.yearLow || 1
  const position = Math.min(100, Math.max(0, ((quote.price - quote.yearLow) / span) * 100))
  const Icon = quote.id === 'brent' ? Droplet : TrendingUp
  const Arrow = up ? ArrowUpRight : ArrowDownRight

  return (
    <li className="flex min-w-[15rem] flex-1 snap-start flex-col gap-2 rounded-lg border bg-card px-3 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground" title={t(language, hint)}>
            <Icon className="size-3.5" aria-hidden="true" />
            {t(language, name)}
          </p>
          <p className="mt-0.5 flex items-baseline gap-2">
            <span className="text-lg font-semibold tabular-nums">{formatPrice(quote.price, quote.id, locale)}</span>
            {quote.changePct !== null && (
              <span
                className={`inline-flex items-center text-xs font-medium tabular-nums ${up ? 'text-status-done' : 'text-status-attention'}`}
              >
                <Arrow className="size-3.5" aria-hidden="true" />
                {up ? '+' : ''}
                {quote.changePct.toFixed(2)}%
              </span>
            )}
          </p>
        </div>
        <Sparkline values={quote.closes} up={up} />
      </div>
      <div>
        <div className="relative h-1 rounded-full bg-muted" aria-hidden="true">
          <span
            className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary"
            style={{ left: `${position}%` }}
          />
        </div>
        <p className="mt-1 flex justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
          <span>
            {t(language, '12-mo low')} {formatPrice(quote.yearLow, quote.id, locale)}
          </span>
          <span>
            {t(language, '12-mo high')} {formatPrice(quote.yearHigh, quote.id, locale)}
          </span>
        </p>
      </div>
    </li>
  )
}

/** Brent oil, S&P 500 and Dow Jones: today's price and the 12-month low/high, at the top of every page. */
export function MarketTicker() {
  const { language } = usePreferences()
  const [data, setData] = useState<MarketsResponse | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        const res = await fetch('/api/markets')
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const body = (await res.json()) as MarketsResponse
        if (alive) {
          setData(body)
          setFailed(false)
        }
      } catch {
        if (alive) setFailed(true)
      }
    }
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])

  const locale = language === 'uk' ? 'uk-UA' : 'en-US'

  if (!data) {
    if (failed) {
      return (
        <p role="status" className="mb-5 text-xs text-muted-foreground">
          {t(language, 'Market quotes are unavailable right now.')}
        </p>
      )
    }
    return (
      <ul className="mb-5 flex gap-3 overflow-hidden" aria-hidden="true">
        {MARKETS.map((m) => (
          <li key={m.id} className="h-[5.25rem] min-w-[15rem] flex-1 animate-pulse rounded-lg border bg-muted/40" />
        ))}
      </ul>
    )
  }

  const asOf = data.quotes.reduce((latest, q) => (q.asOf > latest ? q.asOf : latest), '')
  return (
    <section aria-label={t(language, 'Market quotes')} className="mb-5">
      <ul className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
        {data.quotes.map((quote) => (
          <QuoteCard key={quote.id} quote={quote} locale={locale} />
        ))}
      </ul>
      <p className="mt-1 text-[11px] text-muted-foreground">
        {t(language, 'Source')}: {data.source}
        {asOf &&
          ` · ${new Date(asOf).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
        {' · '}
        {t(language, 'updates every 15 min, may be delayed')}
      </p>
    </section>
  )
}
