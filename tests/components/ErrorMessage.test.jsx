import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api'
import ErrorBoundary from '@/components/ErrorBoundary.jsx'
import ErrorMessage from '@/components/ErrorMessage.jsx'

describe('ErrorMessage', () => {
  it('shows nothing without error', () => {
    const { container } = render(<ErrorMessage error={null} />)
    expect(container.firstChild).toBeNull()
  })

  it('shows the message of an ApiError as an alert', () => {
    render(<ErrorMessage error={new ApiError({ status: 404, code: 'not_found', message: 'Submission with id=999 not found' })} />)
    expect(screen.getByRole('alert').textContent).toContain('Submission with id=999 not found')
  })

  it('lists the field errors of a 422', () => {
    const error = new ApiError({ status: 422, message: 'Validation failed', details: { title: ["can't be blank"] } })
    render(<ErrorMessage error={error} />)
    expect(screen.getByText("title can't be blank")).toBeTruthy()
  })

  it('shows the network error message', () => {
    render(<ErrorMessage error={ApiError.network()} />)
    expect(screen.getByRole('alert').textContent).toContain('No es pot connectar amb el servidor')
  })

  it('shows a retry button only when onRetry is given', () => {
    const onRetry = vi.fn()
    const { rerender } = render(<ErrorMessage error="Oops" />)
    expect(screen.queryByRole('button')).toBeNull()

    rerender(<ErrorMessage error="Oops" onRetry={onRetry} />)
    fireEvent.click(screen.getByRole('button', { name: 'Torna-ho a provar' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe('ErrorBoundary', () => {
  it('shows an error message instead of a blank page when a child throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    function Broken() {
      throw new Error('boom')
    }

    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert').textContent).toContain('boom')
  })

  it('renders its children when nothing fails', () => {
    render(
      <ErrorBoundary>
        <p>all good</p>
      </ErrorBoundary>,
    )
    expect(screen.getByText('all good')).toBeTruthy()
  })
})