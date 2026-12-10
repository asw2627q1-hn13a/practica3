import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setActiveApiKey } from '@/api'
import CommentNode from '@/components/CommentNode.jsx'
import { USERS } from '@/config/users.js'

// The first hardcoded user wrote the comment; the second one wrote the reply.
const [OWNER, OTHER] = USERS
const reply = {
  id: 6,
  body: 'Una resposta',
  user: { id: OTHER.userId, username: 'bob' },
  created_at: '2026-12-01T11:00:00Z',
  replies: [],
}
const comment = {
  id: 5,
  body: 'Text original',
  user: { id: OWNER.userId, username: 'alice' },
  created_at: '2026-12-01T10:00:00Z',
  replies: [reply],
}

function renderNode(props = {}) {
  const handlers = {
    onReply: vi.fn(async () => {}),
    onEdit: vi.fn(async () => {}),
    onDelete: vi.fn(async () => {}),
    ...props,
  }
  render(
    <MemoryRouter>
      <ul>
        <CommentNode comment={comment} {...handlers} />
      </ul>
    </MemoryRouter>,
  )
  return handlers
}

const buttons = (name) => screen.queryAllByRole('button', { name })

beforeEach(() => setActiveApiKey(OWNER.apiKey))

describe('CommentNode: edit and delete own comment (FE-12)', () => {
  it('shows edita and esborra only on the comments of the active user', () => {
    renderNode()

    // respon on both comments, edita and esborra only on the owner's one.
    expect(buttons('respon')).toHaveLength(2)
    expect(buttons('edita')).toHaveLength(1)
    expect(buttons('esborra')).toHaveLength(1)
  })

  it('shows them on the reply when the other user is chosen', () => {
    setActiveApiKey(OTHER.apiKey)
    renderNode()

    expect(buttons('edita')).toHaveLength(1)
    const replyItem = screen.getByText('Una resposta').closest('li')
    expect(replyItem.querySelector('.comment__actions').textContent).toBe('respon | edita | esborra')
  })

  it('updates the actions when the active user changes', () => {
    setActiveApiKey('no-such-key')
    renderNode()
    expect(buttons('edita')).toHaveLength(0)

    act(() => setActiveApiKey(OWNER.apiKey))

    expect(buttons('edita')).toHaveLength(1)
  })

  it('shows nothing without the edit and delete handlers', () => {
    renderNode({ onEdit: undefined, onDelete: undefined })

    expect(buttons('edita')).toHaveLength(0)
    expect(buttons('esborra')).toHaveLength(0)
    expect(buttons('respon')).toHaveLength(2)
  })

  it('edits the text in a form filled in with it', async () => {
    const { onEdit } = renderNode()

    fireEvent.click(buttons('edita')[0])
    const textarea = screen.getByRole('textbox', { name: 'Edita el comentari' })
    expect(textarea.value).toBe('Text original')

    fireEvent.change(textarea, { target: { value: '  Text nou  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    await waitFor(() => expect(onEdit).toHaveBeenCalledWith(5, 'Text nou'))
    await waitFor(() => expect(screen.queryByRole('textbox', { name: 'Edita el comentari' })).toBeNull())
  })

  it('does not save a blank text', async () => {
    const { onEdit } = renderNode()

    fireEvent.click(buttons('edita')[0])
    fireEvent.change(screen.getByRole('textbox', { name: 'Edita el comentari' }), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    expect((await screen.findByRole('alert')).textContent).toContain('El comentari no pot estar en blanc.')
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('keeps the form and shows the error when saving fails', async () => {
    const { onEdit } = renderNode({
      onEdit: vi.fn(async () => {
        throw new Error('No tens permís')
      }),
    })

    fireEvent.click(buttons('edita')[0])
    fireEvent.click(screen.getByRole('button', { name: 'desa' }))

    expect((await screen.findByRole('alert')).textContent).toContain('No tens permís')
    expect(onEdit).toHaveBeenCalledOnce()
    expect(screen.getByRole('textbox', { name: 'Edita el comentari' }).value).toBe('Text original')
  })

  it('goes back to the text with cancel·la', () => {
    const { onEdit } = renderNode()

    fireEvent.click(buttons('edita')[0])
    fireEvent.click(screen.getByRole('button', { name: 'cancel·la' }))

    expect(screen.getByText('Text original')).toBeTruthy()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('deletes it after confirming', async () => {
    const confirm = vi.fn(() => true)
    vi.stubGlobal('confirm', confirm)
    const { onDelete } = renderNode({ onDelete: vi.fn(() => new Promise(() => {})) })

    fireEvent.click(buttons('esborra')[0])

    expect(confirm.mock.calls[0][0]).toContain('També se n’esborraran les respostes.')
    expect(onDelete).toHaveBeenCalledWith(5)
    expect(await screen.findByRole('button', { name: 'esborrant…' })).toBeTruthy()
  })

  it('does not delete anything if the confirmation is cancelled', () => {
    vi.stubGlobal('confirm', vi.fn(() => false))
    const { onDelete } = renderNode()

    fireEvent.click(buttons('esborra')[0])

    expect(onDelete).not.toHaveBeenCalled()
  })

  it('shows the error and lets it try again when the delete fails', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    renderNode({
      onDelete: vi.fn(async () => {
        throw new Error('No tens permís')
      }),
    })

    fireEvent.click(buttons('esborra')[0])

    expect((await screen.findByRole('alert')).textContent).toContain('No tens permís')
    expect(buttons('esborra')[0].disabled).toBe(false)
  })
})
