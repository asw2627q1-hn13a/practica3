import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { getActiveApiKey, setActiveApiKey } from '@/api'
import UserSelector from '@/components/UserSelector.jsx'
import { DEFAULT_USER, USERS } from '@/config/users.js'

beforeEach(() => {
  // Start every test with no user chosen.
  localStorage.clear()
  setActiveApiKey(null)
})

describe('UserSelector', () => {
  it('offers more than two users', () => {
    render(<UserSelector />)
    const options = screen.getAllByRole('option')
    expect(USERS.length).toBeGreaterThan(2)
    expect(options).toHaveLength(USERS.length)
  })

  it('selects the default user when nobody has been chosen yet', () => {
    render(<UserSelector />)
    expect(getActiveApiKey()).toBe(DEFAULT_USER.apiKey)
    expect(screen.getByRole('combobox').value).toBe(DEFAULT_USER.id)
  })

  it('keeps the user already chosen instead of resetting to the default', () => {
    const other = USERS[USERS.length - 1]
    setActiveApiKey(other.apiKey)

    render(<UserSelector />)

    expect(getActiveApiKey()).toBe(other.apiKey)
    expect(screen.getByRole('combobox').value).toBe(other.id)
  })

  it('changes the active api-key when another user is picked', () => {
    render(<UserSelector />)
    const other = USERS[1]

    fireEvent.change(screen.getByRole('combobox'), { target: { value: other.id } })

    expect(getActiveApiKey()).toBe(other.apiKey)
    expect(screen.getByRole('combobox').value).toBe(other.id)
  })
})
