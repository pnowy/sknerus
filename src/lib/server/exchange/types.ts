export const FETCH_TIMEOUT_MS = 10_000

export interface ExchangeRateProvider {
  readonly name: string
  /** Whether fetchRate honours the date; false means it always returns the latest rate */
  readonly historical: boolean
  fetchRate(date: string, from: string, to: string): Promise<number>
}
