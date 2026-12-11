'use client'

import { useEffect, useState } from 'react'

type CopyState = 'idle' | 'copied' | 'failed'

const LABELS: Record<CopyState, string> = {
  idle: 'Copy issue',
  copied: 'Copied',
  failed: 'Copy failed'
}

export function CopyIssueButton({ report }: { report: string }) {
  const [state, setState] = useState<CopyState>('idle')

  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(report)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="min-h-10 rounded border border-border-default px-4 font-semibold hover:border-accent-sentinel"
    >
      {LABELS[state]}
    </button>
  )
}
