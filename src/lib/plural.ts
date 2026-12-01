/** German has two forms: singular for exactly 1, plural for everything else (including 0). */
export function plural(count: number, one: string, other: string): string {
  return count === 1 ? one : other
}
