'use client'

import { useEffect, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, Coins, Droplet, Euro, TrendingUp } from 'lucide-react'
import { usePreferences } from '@/components/preferences'
import { t } from '@/lib/i18n'
import { MARKETS, type MarketQuote, type MarketsResponse } from '@/lib/markets'

const REFRESH_MS = 15 * 60 * 1000

const NAMES: Record<MarketQuote['id'], { name: string; hint: string; icon: typeof Droplet }> = {
  brent: { name: 'Brent oil', hint: 'USD per barrel', icon: Droplet },
  gold: { name: 'Gold', hint: 'USD per troy ounce', icon: Coins },
  eurusd: { name: 'EUR/USD', hint: 'US dollars for 1 euro', icon: Euro },
  sp500: { name: 'S&P 500', hint: '500 largest US companies', icon: TrendingUp },
  dow: { name: 'Dow Jones', hint: '30 major US companies', icon: TrendingUp },
}

function formatPrice(value: number, id: MarketQuote['id'], locale: string): string {
  const info = MARKETS.find((m) => m.id === id)
  const decimals = info?.decimals ?? 2
  const text = value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return info?.dollar ? `$${text}` : text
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
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-6 w-12 shrink-0" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        className={up ? 'stroke-status-done' : 'stroke-status-attention'}
      />
    </svg>
  )
}

function QuoteCard({ quote, locale }: { quote: MarketQuote; locale: string }) {
  const { language } = usePreferences()
  const { name, hint, icon: Icon } = NAMES[quote.id]
  const up = (quote.changePct ?? 0) >= 0
  const span = quote.yearHigh - quote.yearLow || 1
  const position = Math.min(100, Math.max(0, ((quote.price - quote.yearLow) / span) * 100))
  const Arrow = up ? ArrowUpRight : ArrowDownRight

  return (
    <li className="flex min-w-[10.5rem] flex-1 basis-0 snap-start flex-col gap-1.5 rounded-lg border bg-card px-2.5 py-2">
      <div className="flex items-center justify-between gap-1.5">
        <p className="flex min-w-0 items-center gap-1 text-xs font-medium text-muted-foreground" title={t(language, hint)}>
          <Icon className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{t(language, name)}</span>
        </p>
        {quote.changePct !== null && (
          <span
            className={`inline-flex shrink-0 items-center text-[11px] font-medium tabular-nums ${up ? 'text-status-done' : 'text-status-attention'}`}
          >
            <Arrow className="size-3" aria-hidden="true" />
            {up ? '+' : ''}
            {quote.changePct.toFixed(2)}%
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-1.5">
        <span className="text-base font-semibold tabular-nums">{formatPrice(quote.price, quote.id, locale)}</span>
        <Sparkline values={quote.closes} up={up} />
      </div>
      <div>
        <div className="relative h-1 rounded-full bg-muted" aria-hidden="true">
          <span
            className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-primary"
            style={{ left: `${position}%` }}
          />
        </div>
        <p
          className="mt-1 flex justify-between gap-1 text-[10px] text-muted-foreground tabular-nums"
          title={t(language, '12-month low and high')}
        >
          <span>
            {t(language, 'min')} {formatPrice(quote.yearLow, quote.id, locale)}
          </span>
          <span>
            {t(language, 'max')} {formatPrice(quote.yearHigh, quote.id, locale)}
          </span>
        </p>
      </div>
    </li>
  )
}

/** Oil, gold, EUR/USD, S&P 500 and Dow Jones: today's price and the 12-month low/high, at the top of every page. */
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
      <ul className="mb-5 flex gap-2 overflow-hidden" aria-hidden="true">
        {MARKETS.map((m) => (
          <li key={m.id} className="h-[5.5rem] min-w-[10.5rem] flex-1 basis-0 animate-pulse rounded-lg border bg-muted/40" />
        ))}
      </ul>
    )
  }

  const order = MARKETS.map((m) => m.id)
  const quotes = [...data.quotes].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  const asOf = quotes.reduce((latest, q) => (q.asOf > latest ? q.asOf : latest), '')
  return (
    <section aria-label={t(language, 'Market quotes')} className="mb-5">
      <ul className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-1">
        {quotes.map((quote) => (
          <QuoteCard key={quote.id} quote={quote} locale={locale} />
        ))}
      </ul>
      <p className="mt-1 text-[11px] text-muted-foreground">
        {t(language, 'Source')}: {data.source}
        {asOf &&
          ` · ${new Date(asOf).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
        {' · '}
        {t(language, 'min / max over 12 months, updates every 15 min, may be delayed')}
      </p>
    </section>
  )
}
