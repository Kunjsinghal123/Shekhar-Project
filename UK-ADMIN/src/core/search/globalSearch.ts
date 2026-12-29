export function globalSearch<T>(items: T[], query: string): T[] {
  if (!query.trim()) return items
  const q = query.toLowerCase().trim()
  return items.filter((item) => JSON.stringify(item).toLowerCase().includes(q))
}