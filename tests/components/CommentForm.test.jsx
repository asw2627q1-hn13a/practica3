import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api'
import CommentForm from '@/components/CommentForm.jsx'

function renderForm(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn(async () => {})
  render(<CommentForm label="Comentari nou" submitLabel="afegeix un comentari" onSubmit={onSubmit} {...props} />)
  return onSubmit
}

const textarea = () => screen.getByRole('textbox', { name: 'Comentari nou' })
const write = (text) => fireEvent.change(textarea(), { target: { value: text } })
const send = () => fireEvent.click(screen.getByRole('button', { name: 'afegeix un comentari' }))

describe('CommentForm (FE-11)', () => {
  it('sends the trimmed text and empties the textarea', async () => {
    const onSubmit = renderForm()

    write('  Molt bon article  ')
    await act(async () => send())

    expect(onSubmit).toHaveBeenCalledWith('Molt bon article')
    expect(textarea().value).toBe('')
  })

  it('does not send a blank comment', () => {
    const onSubmit = renderForm()

    write('   ')
    send()

    expect(screen.getByRole('alert').textContent).toContain('El comentari no pot estar en blanc.')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows the error and keeps the text when the request fails', async () => {
    const error = new ApiError({ status: 422, code: 'unprocessable_entity', message: 'Validation failed' })
    renderForm({ onSubmit: vi.fn(async () => Promise.reject(error)) })

    write('Hola')
    await act(async () => send())

    expect(screen.getByRole('alert').textContent).toContain('Validation failed')
    expect(textarea().value).toBe('Hola')
    expect(screen.getByRole('button', { name: 'afegeix un comentari' }).disabled).toBe(false)
  })

  it('disables the button while sending, so it is not sent twice', async () => {
    let finish
    const onSubmit = renderForm({ onSubmit: vi.fn(() => new Promise((resolve) => (finish = resolve))) })

    write('Hola')
    const button = screen.getByRole('button', { name: 'afegeix un comentari' })
    fireEvent.click(button)
    fireEvent.click(button)

    expect(screen.getByRole('button', { name: 'enviant…' }).disabled).toBe(true)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    await act(async () => finish())
  })

  it('has a cancel button only when onCancel is given', () => {
    const onCancel = vi.fn()
    renderForm({ onCancel })

    fireEvent.click(screen.getByRole('button', { name: 'cancel·la' }))

    expect(onCancel).toHaveBeenCalled()
  })
})
