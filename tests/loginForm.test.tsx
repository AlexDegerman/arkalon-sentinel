import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { LoginForm } from '@/components/LoginForm'

vi.mock('@/app/actions/auth', () => ({
  login: vi.fn()
}))

describe('LoginForm', () => {
  it('renders matching error alerts and no alert for null', () => {
    const invalid = renderToStaticMarkup(<LoginForm error="invalid" next="/" />)
    expect(invalid).toContain('role="alert"')
    expect(invalid).toContain('Invalid key')

    const rate = renderToStaticMarkup(<LoginForm error="rate" next="/" />)
    expect(rate).toContain('role="alert"')
    expect(rate).toContain('Too many attempts, wait a minute')

    const clean = renderToStaticMarkup(<LoginForm error={null} next="/" />)
    expect(clean).not.toContain('role="alert"')
  })

  it('renders the hidden next input with its value', () => {
    const html = renderToStaticMarkup(
      <LoginForm error={null} next="/issues/abc?x=1" />
    )
    expect(html).toContain(
      '<input type="hidden" name="next" value="/issues/abc?x=1"/>'
    )
  })
})
