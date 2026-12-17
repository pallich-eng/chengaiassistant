/** Market quotes shown in the bar at the top of the site (Brent oil, S&P 500, Dow Jones). */

export type MarketId = 'brent' | 'sp500' | 'dow'

export interface MarketQuote {
  id: MarketId
  /** Last price (USD per barrel for oil, index points for indices). */
  price: number
  /** Change against the previous trading day's close, in percent. */
  changePct: number | null
  /** Lowest and highest price of the last 12 months. */
  yearLow: number
  yearHigh: number
  /** Daily closes of the last 12 months, thinned out for the small chart. */
  closes: number[]
  /** Time of the last price, ISO 8601. */
  asOf: string
}

export interface MarketsResponse {
  quotes: MarketQuote[]
  /** Source name shown under the bar. */
  source: string
}

export const MARKETS: { id: MarketId; symbol: string; unit: 'usd' | 'points' }[] = [
  { id: 'brent', symbol: 'BZ=F', unit: 'usd' },
  { id: 'sp500', symbol: '^GSPC', unit: 'points' },
  { id: 'dow', symbol: '^DJI', unit: 'points' },
]
