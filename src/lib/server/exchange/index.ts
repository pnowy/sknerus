import { ExchangeProvider } from '@/lib/shared/types/exchange-provider'
import type { Config } from '@/lib/shared/types/expense'
import { ExchangeRateApiProvider } from './exchangerate-api'
import { FallbackProvider } from './fallback'
import { FrankfurterProvider } from './frankfurter'
import type { ExchangeRateProvider } from './types'

/** The selected provider, backed by the other one when it can be used */
export function createExchangeProvider(config: Config): ExchangeRateProvider {
  const apiKey = config.exchangeApiKey || process.env.EXCHANGE_RATE_API_KEY
  switch (config.exchangeProvider) {
    case ExchangeProvider.ExchangeRateApi: {
      if (!apiKey) throw new Error('ExchangeRate-API key is not configured')
      return new FallbackProvider(new ExchangeRateApiProvider(apiKey), new FrankfurterProvider())
    }
    default:
      return apiKey ? new FallbackProvider(new FrankfurterProvider(), new ExchangeRateApiProvider(apiKey)) : new FrankfurterProvider()
  }
}

export type { ExchangeRateProvider }
