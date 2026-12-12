import { afterEach, describe, expect, it, vi } from 'vitest'
import { FrankfurterProvider } from './frankfurter'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status })
}

describe('FrankfurterProvider', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('uses Frankfurter when it answers', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ rates: { PLN: 4.25 } }))
    await expect(new FrankfurterProvider().fetchRate('2026-12-01', 'EUR', 'PLN')).resolves.toBe(4.25)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.frankfurter.dev/v1/2026-12-01?base=EUR&symbols=PLN')
  })

  it('asks the second host when Frankfurter fails', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json({}, 503))
      .mockResolvedValueOnce(json({ rates: { PLN: 4.24 } }))
    await expect(new FrankfurterProvider().fetchRate('2026-12-01', 'EUR', 'PLN')).resolves.toBe(4.24)
    expect(fetchSpy.mock.calls[1][0]).toBe('https://allratestoday.com/api/compat/frankfurter/2026-12-01?base=EUR&symbols=PLN')
  })

  it('throws when both hosts fail', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'))
    await expect(new FrankfurterProvider().fetchRate('2026-12-01', 'EUR', 'PLN')).rejects.toThrow('network down')
  })

  it('rejects currencies Frankfurter does not carry without a request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    await expect(new FrankfurterProvider().fetchRate('2026-12-01', 'EUR', 'MVR')).rejects.toThrow(/does not support MVR/)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
