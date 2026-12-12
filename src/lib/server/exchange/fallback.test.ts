import { afterEach, describe, expect, it, vi } from 'vitest'
import { FallbackProvider } from '@/lib/server/exchange/fallback'
import type { ExchangeRateProvider } from '@/lib/server/exchange/types'
import { todayISO } from '@/lib/shared/date-utils'

vi.mock('@/lib/logging', () => ({
  logger: { named: () => ({ warn: vi.fn() }) },
}))

function provider(name: string, historical: boolean, result: number | Error): ExchangeRateProvider {
  return {
    name,
    historical,
    fetchRate: vi.fn(async () => {
      if (result instanceof Error) throw result
      return result
    }),
  }
}

const PAST_DATE = '2020-01-15'

describe('FallbackProvider', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('when the primary provider answers', () => {
    it('should return its rate without asking the fallback', async () => {
      const primary = provider('Primary', true, 4.25)
      const fallback = provider('Fallback', true, 4.3)

      await expect(new FallbackProvider(primary, fallback).fetchRate(PAST_DATE, 'EUR', 'PLN')).resolves.toBe(4.25)
      expect(fallback.fetchRate).not.toHaveBeenCalled()
    })
  })

  describe('when the primary provider fails', () => {
    it('should return the rate from a historical fallback for a past date', async () => {
      const primary = provider('Primary', false, new Error('primary down'))
      const fallback = provider('Fallback', true, 4.3)

      await expect(new FallbackProvider(primary, fallback).fetchRate(PAST_DATE, 'EUR', 'PLN')).resolves.toBe(4.3)
      expect(fallback.fetchRate).toHaveBeenCalledWith(PAST_DATE, 'EUR', 'PLN')
    })

    it('should return the rate from a latest-only fallback for today', async () => {
      const primary = provider('Primary', true, new Error('primary down'))
      const fallback = provider('Fallback', false, 4.3)

      await expect(new FallbackProvider(primary, fallback).fetchRate(todayISO(), 'EUR', 'PLN')).resolves.toBe(4.3)
    })

    it('should not ask a latest-only fallback for a past date', async () => {
      const primary = provider('Primary', true, new Error('primary down'))
      const fallback = provider('Fallback', false, 4.3)

      await expect(new FallbackProvider(primary, fallback).fetchRate(PAST_DATE, 'EUR', 'PLN')).rejects.toThrow('primary down')
      expect(fallback.fetchRate).not.toHaveBeenCalled()
    })

    it('should throw the primary error when the fallback fails too', async () => {
      const primary = provider('Primary', true, new Error('primary down'))
      const fallback = provider('Fallback', true, new Error('fallback down'))

      await expect(new FallbackProvider(primary, fallback).fetchRate(PAST_DATE, 'EUR', 'PLN')).rejects.toThrow('primary down')
    })
  })
})
