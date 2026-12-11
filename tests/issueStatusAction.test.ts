import { beforeEach, describe, expect, it, vi } from 'vitest'
import { setIssueStatus } from '@/app/actions/issueStatus'

const { requireAdmin, query, revalidatePath } = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  query: vi.fn(),
  revalidatePath: vi.fn()
}))

vi.mock('@/lib/adminAuth', () => ({ requireAdmin }))
vi.mock('@/lib/db', () => ({ pool: { query } }))
vi.mock('next/cache', () => ({ revalidatePath }))

const VALID_ID = '8c1f3e2a-4b7d-4e19-9a3c-2d6f5b8e1a04'

function makeForm(id: string, status: string): FormData {
  const fd = new FormData()
  fd.set('id', id)
  fd.set('status', status)
  return fd
}

describe('setIssueStatus action', () => {
  beforeEach(() => {
    requireAdmin.mockReset().mockResolvedValue(undefined)
    query.mockReset().mockResolvedValue({ rows: [] })
    revalidatePath.mockReset()
  })

  it('runs no query when requireAdmin throws', async () => {
    requireAdmin.mockRejectedValue(new Error('REDIRECT:/login'))
    await expect(
      setIssueStatus(makeForm(VALID_ID, 'resolved'))
    ).rejects.toThrow('REDIRECT:/login')
    expect(query).not.toHaveBeenCalled()
  })

  it('updates status and revalidates list and detail paths', async () => {
    await setIssueStatus(makeForm(VALID_ID, 'resolved'))
    expect(query.mock.calls[0][1]).toEqual([VALID_ID, 'resolved'])
    expect(revalidatePath).toHaveBeenCalledWith('/')
    expect(revalidatePath).toHaveBeenCalledWith(`/issues/${VALID_ID}`)
  })

  it('runs no query and revalidates nothing for invalid id or status', async () => {
    await setIssueStatus(makeForm('bad-id', 'resolved'))
    await setIssueStatus(makeForm(VALID_ID, 'bogus'))
    expect(query).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('accepts all three statuses', async () => {
    for (const status of ['unresolved', 'resolved', 'ignored']) {
      await setIssueStatus(makeForm(VALID_ID, status))
    }
    expect(query).toHaveBeenCalledTimes(3)
  })
})
