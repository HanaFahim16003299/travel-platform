// Pluralize helper: Mohamed Hesham

// pluralize(1, 'like') -> "1 like", pluralize(3, 'like') -> "3 likes"
export function pluralize(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
