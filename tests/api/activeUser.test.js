import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getActiveApiKey, onActiveApiKeyChange, setActiveApiKey } from '@/api/core/activeUser.js'

describe('activeUser', () => {
  beforeEach(() => {
    setActiveApiKey(null)
  })

  it('has no api-key by default', () => {
    expect(getActiveApiKey()).toBeNull()
  })

  it('stores and returns the api-key', () => {
    setActiveApiKey('key-alice')
    expect(getActiveApiKey()).toBe('key-alice')
  })

  it('persists the api-key in localStorage so it survives a reload', () => {
    setActiveApiKey('key-alice')
    expect(localStorage.getItem('hn.activeApiKey')).toBe('key-alice')
  })

  it('removes the api-key when set to null', () => {
    setActiveApiKey('key-alice')
    setActiveApiKey(null)
    expect(getActiveApiKey()).toBeNull()
    expect(localStorage.getItem('hn.activeApiKey')).toBeNull()
  })

  it('notifies subscribers and stops after unsubscribing', () => {
    const listener = vi.fn()
    const unsubscribe = onActiveApiKeyChange(listener)

    setActiveApiKey('key-bob')
    expect(listener).toHaveBeenCalledWith('key-bob')

    unsubscribe()
    setActiveApiKey('key-carol')
    expect(listener).toHaveBeenCalledTimes(1)
  })
})