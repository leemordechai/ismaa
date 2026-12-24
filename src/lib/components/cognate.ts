import type { CognateKind } from '../types.ts';

export const cognateKind: Record<CognateKind, { label: string; wash: string }> = {
	true: { label: 'True bridge', wash: 'bg-olive-wash' },
	shifted: { label: 'Shifted meaning', wash: 'bg-clay-wash' },
	'false-friend': { label: 'False friend', wash: 'bg-clay-wash' },
	loan: { label: 'Loanword', wash: 'bg-paper-deep' }
};
