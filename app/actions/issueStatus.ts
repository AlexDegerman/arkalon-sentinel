'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireAdmin } from '@/lib/adminAuth'
import { pool } from '@/lib/db'
import { ISSUE_STATUSES } from '@/types/issue'

const inputSchema = z.object({
  id: z.uuid(),
  status: z.enum(ISSUE_STATUSES)
})

export async function setIssueStatus(formData: FormData): Promise<void> {
  await requireAdmin()

  const parsed = inputSchema.safeParse({
    id: formData.get('id'),
    status: formData.get('status')
  })
  if (!parsed.success) return

  await pool.query(
    `
    UPDATE issues
    SET
      status = $2
    WHERE id = $1
    `,
    [parsed.data.id, parsed.data.status]
  )

  revalidatePath('/')
  revalidatePath(`/issues/${parsed.data.id}`)
}
