import { afterEach, describe, expect, it, vi } from 'vitest'
import { ExchangeRateApiProvider } from '@/lib/server/exchange/exchangerate-api'
import { FallbackProvider } from '@/lib/server/exchange/fallback'
import { FrankfurterProvider } from '@/lib/server/exchange/frankfurter'
import { createExchangeProvider } from '@/lib/server/exchange/index'
import { ExchangeProvider } from '@/lib/shared/types/exchange-provider'
import type { Config } from '@/lib/shared/types/expense'

function config(overrides: Partial<Config>): Config {
  return { exchangeProvider: ExchangeProvider.Frankfurter, ...overrides } as Config
}

describe('createExchangeProvider', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe('when Frankfurter is selected', () => {
    it('should use Frankfurter alone without an ExchangeRate-API key', () => {
      vi.stubEnv('EXCHANGE_RATE_API_KEY', '')
      expect(createExchangeProvider(config({}))).toBeInstanceOf(FrankfurterProvider)
    })

    it('should back Frankfurter with ExchangeRate-API when a key is configured', () => {
      const provider = createExchangeProvider(config({ exchangeApiKey: 'key' }))
      expect(provider).toBeInstanceOf(FallbackProvider)
      expect(provider.name).toBe('Frankfurter')
    })

    it('should back Frankfurter with ExchangeRate-API when the key comes from the environment', () => {
      vi.stubEnv('EXCHANGE_RATE_API_KEY', 'env-key')
      expect(createExchangeProvider(config({}))).toBeInstanceOf(FallbackProvider)
    })
  })

  describe('when ExchangeRate-API is selected', () => {
    it('should back ExchangeRate-API with Frankfurter', () => {
      const provider = createExchangeProvider(config({ exchangeProvider: ExchangeProvider.ExchangeRateApi, exchangeApiKey: 'key' }))
      expect(provider).toBeInstanceOf(FallbackProvider)
      expect(provider.name).toBe(new ExchangeRateApiProvider('key').name)
    })

    it('should throw when no key is configured', () => {
      vi.stubEnv('EXCHANGE_RATE_API_KEY', '')
      expect(() => createExchangeProvider(config({ exchangeProvider: ExchangeProvider.ExchangeRateApi }))).toThrow(
        'ExchangeRate-API key is not configured'
      )
    })
  })
})
