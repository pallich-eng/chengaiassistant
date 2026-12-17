/** Market quotes shown in the bar at the top of the site. */

export type MarketId = 'brent' | 'gold' | 'eurusd' | 'sp500' | 'dow'

export interface MarketQuote {
  id: MarketId
  /** Last price (USD per barrel / per troy ounce, USD per 1 EUR, or index points). */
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

export interface MarketInfo {
  id: MarketId
  /** Yahoo Finance symbol. */
  symbol: string
  /** Put a $ in front of the price. */
  dollar: boolean
  /** Digits after the decimal point. */
  decimals: number
}

export const MARKETS: MarketInfo[] = [
  { id: 'brent', symbol: 'BZ=F', dollar: true, decimals: 2 },
  { id: 'gold', symbol: 'GC=F', dollar: true, decimals: 0 },
  { id: 'eurusd', symbol: 'EURUSD=X', dollar: false, decimals: 4 },
  { id: 'sp500', symbol: '^GSPC', dollar: false, decimals: 0 },
  { id: 'dow', symbol: '^DJI', dollar: false, decimals: 0 },
]
