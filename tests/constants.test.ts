import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ALERT_COLOR_ERROR,
  ALERT_COLOR_WARNING,
  ALERT_MAX_STEP,
  COOLDOWN_LADDER_HOURS
} from '@/constants/alerts'
import { APP_CONTEXTS } from '@/constants/apps'

describe('constants', () => {
  it('defines COOLDOWN_LADDER_HOURS and ALERT_MAX_STEP', () => {
    expect(COOLDOWN_LADDER_HOURS).toEqual([1, 4, 12, 24])
    expect(ALERT_MAX_STEP).toBe(COOLDOWN_LADDER_HOURS.length - 1)
  })

  it('matches alert colors with CSS status tokens in globals.css', () => {
    const css = readFileSync(resolve(process.cwd(), 'app/globals.css'), 'utf8')
    const failMatch = css.match(/--color-status-fail:\s*#([0-9a-fA-F]{6})/)
    const warnMatch = css.match(/--color-status-warning:\s*#([0-9a-fA-F]{6})/)

    expect(failMatch).not.toBeNull()
    expect(warnMatch).not.toBeNull()
    expect(ALERT_COLOR_ERROR).toBe(Number.parseInt(failMatch![1], 16))
    expect(ALERT_COLOR_WARNING).toBe(Number.parseInt(warnMatch![1], 16))
  })

  it('provides non-empty name and context for every ecosystem slug', () => {
    for (const slug of ['network', 'daily', 'rps', 'labs', 'nexus', 'ops']) {
      expect(APP_CONTEXTS[slug]).toBeDefined()
      expect(APP_CONTEXTS[slug].name.trim().length).toBeGreaterThan(0)
      expect(APP_CONTEXTS[slug].context.trim().length).toBeGreaterThan(0)
    }
  })
})
