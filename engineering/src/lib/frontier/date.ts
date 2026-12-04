/** Shared local calendar date for memory cards, explanations and exports. */
export const localMemoryDay = (iso?: string) => iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
