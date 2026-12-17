import { NextResponse } from 'next/server'
import { MARKETS, type MarketQuote, type MarketsResponse } from '@/lib/markets'

/**
 * Quotes for the bar at the top of the site: Brent crude oil, gold, EUR/USD, S&P 500 and Dow Jones.
 *
 * Source: Yahoo Finance chart API (free, no API key). The server asks Yahoo, not the browser,
 * so there are no CORS problems, and the answer is cached for 15 minutes, so Yahoo sees only
 * a few requests an hour however many people open the site.
 *
 *   GET /api/markets  →  { quotes: MarketQuote[], source }
 */
export const runtime = 'nodejs'

const CACHE_SECONDS = 15 * 60
const CHART_POINTS = 60

interface YahooChart {
  chart?: {
    result?: {
      meta?: { regularMarketPrice?: number; regularMarketTime?: number }
      timestamp?: number[]
      indicators?: { quote?: { close?: (number | null)[]; high?: (number | null)[]; low?: (number | null)[] }[] }
    }[]
  }
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

function thin(values: number[], points: number): number[] {
  if (values.length <= points) return values
  const step = (values.length - 1) / (points - 1)
  return Array.from({ length: points }, (_, i) => values[Math.round(i * step)])
}

async function fetchQuote(id: MarketQuote['id'], symbol: string): Promise<MarketQuote | null> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1y&interval=1d`
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ChEngAssistant/1.0)', Accept: 'application/json' },
    next: { revalidate: CACHE_SECONDS },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`Yahoo ${symbol}: HTTP ${res.status}`)
  return parseYahooChart(id, (await res.json()) as YahooChart)
}

function parseYahooChart(id: MarketQuote['id'], data: YahooChart): MarketQuote | null {
  const result = data.chart?.result?.[0]
  const q = result?.indicators?.quote?.[0]
  const closes = (q?.close ?? []).filter(isNum)
  if (!result || closes.length < 2) return null

  const live = result.meta?.regularMarketPrice
  const price = isNum(live) ? live : closes[closes.length - 1]
  // The last daily bar is today's (or the last trading day's); the one before it is the previous close.
  const prev = closes[closes.length - 2]
  const highs = (q?.high ?? []).filter(isNum)
  const lows = (q?.low ?? []).filter(isNum)
  const yearHigh = Math.max(price, ...(highs.length ? highs : closes))
  const yearLow = Math.min(price, ...(lows.length ? lows : closes))
  const time = result.meta?.regularMarketTime ?? result.timestamp?.[result.timestamp.length - 1]

  return {
    id,
    price,
    changePct: prev ? ((price - prev) / prev) * 100 : null,
    yearLow,
    yearHigh,
    closes: thin([...closes.slice(0, -1), price], CHART_POINTS).map((v) => Math.round(v * 100) / 100),
    asOf: time ? new Date(time * 1000).toISOString() : new Date().toISOString(),
  }
}

export async function GET() {
  const settled = await Promise.allSettled(MARKETS.map((m) => fetchQuote(m.id, m.symbol)))
  const quotes = settled.flatMap((s) => (s.status === 'fulfilled' && s.value ? [s.value] : []))
  settled.forEach((s) => {
    if (s.status === 'rejected') console.error('[markets]', s.reason)
  })

  if (quotes.length === 0) {
    return NextResponse.json({ error: 'Quotes are unavailable right now' }, { status: 502 })
  }
  const body: MarketsResponse = { quotes, source: 'Yahoo Finance' }
  return NextResponse.json(body, {
    headers: { 'Cache-Control': `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS * 4}` },
  })
}
