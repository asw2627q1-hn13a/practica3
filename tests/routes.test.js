import { paths } from '@/routes.js'

describe('paths', () => {
  it('builds the detail routes', () => {
    expect(paths.submission(7)).toBe('/submissions/7')
    expect(paths.editSubmission(7)).toBe('/submissions/7/edit')
    expect(paths.comment(21)).toBe('/comments/21')
    expect(paths.editComment(21)).toBe('/comments/21/edit')
    expect(paths.user('alice')).toBe('/users/alice')
    expect(paths.editUser('alice')).toBe('/users/alice/edit')
  })

  it('encodes the ids', () => {
    expect(paths.user('a/b c')).toBe('/users/a%2Fb%20c')
  })

  it('builds the search URL, with or without query', () => {
    expect(paths.search()).toBe('/search')
    expect(paths.search('')).toBe('/search')
    expect(paths.search('ruby on rails')).toBe('/search?q=ruby+on+rails')
  })
})
