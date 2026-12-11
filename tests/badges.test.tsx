import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LevelBadge } from '@/components/LevelBadge'
import { StatusPill } from '@/components/StatusPill'

describe('badges', () => {
  it('StatusPill renders label for each status with filled unresolved and outlined others', () => {
    const unresolved = renderToStaticMarkup(<StatusPill status="unresolved" />)
    const resolved = renderToStaticMarkup(<StatusPill status="resolved" />)
    const ignored = renderToStaticMarkup(<StatusPill status="ignored" />)

    expect(unresolved).toContain('Unresolved')
    expect(unresolved).toContain('bg-status-ready')

    expect(resolved).toContain('Resolved')
    expect(resolved).not.toContain('bg-')

    expect(ignored).toContain('Ignored')
    expect(ignored).not.toContain('bg-')
  })

  it('LevelBadge renders level text next to an aria-hidden dot', () => {
    for (const level of ['fatal', 'error', 'warning'] as const) {
      const html = renderToStaticMarkup(<LevelBadge level={level} />)
      expect(html).toContain('aria-hidden="true"')
      expect(html).toContain(level)
    }
  })
})
