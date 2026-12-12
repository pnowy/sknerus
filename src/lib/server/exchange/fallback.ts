import { logger } from '@/lib/logging'
import { todayISO } from '@/lib/shared/date-utils'
import type { ExchangeRateProvider } from './types'

const log = logger.named('exchange')

export class FallbackProvider implements ExchangeRateProvider {
  readonly name: string
  readonly historical: boolean

  constructor(
    private readonly primary: ExchangeRateProvider,
    private readonly fallback: ExchangeRateProvider
  ) {
    this.name = primary.name
    this.historical = primary.historical
  }

  async fetchRate(date: string, from: string, to: string): Promise<number> {
    try {
      return await this.primary.fetchRate(date, from, to)
    } catch (error) {
      // A latest-only fallback would cache today's rate under a past date, so it only covers today
      if (!this.fallback.historical && date !== todayISO()) throw error
      log.warn(`${this.primary.name} failed, trying ${this.fallback.name}`, {
        date,
        from,
        to,
        error: error instanceof Error ? error.message : String(error),
      })
      try {
        return await this.fallback.fetchRate(date, from, to)
      } catch (fallbackError) {
        log.warn(`${this.fallback.name} fallback failed`, {
          error: fallbackError instanceof Error ? fallbackError.message : String(fallbackError),
        })
        throw error
      }
    }
  }
}
