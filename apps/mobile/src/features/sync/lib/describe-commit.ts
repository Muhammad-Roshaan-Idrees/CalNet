import type { CommitResult } from '@/lib/offline/sync-engine';

/** The confirmation shown after saving, honest about whether the server has it yet. */
export function describeCommit(commit: CommitResult | null): { tone: 'success' | 'info'; text: string } {
  if (!commit || commit.status === 'saved') return { tone: 'success', text: 'Saved.' };
  return { tone: 'info', text: 'Saved on this phone. It will sync when you’re back online.' };
}
