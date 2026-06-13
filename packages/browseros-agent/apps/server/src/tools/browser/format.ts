export function formatCoords(coords: { x: number; y: number }): string {
  return `(${Math.round(coords.x)}, ${Math.round(coords.y)})`
}

export function formatHistoryItem(item: {
  id: string
  title?: string
  url?: string
  lastVisitTime?: number
  visitCount?: number
}): string[] {
  const lines: string[] = []
  const date = item.lastVisitTime
    ? new Date(item.lastVisitTime).toISOString()
    : 'Unknown date'
  lines.push(`[${item.id}] ${item.title || 'Untitled'}`)
  lines.push(`    ${item.url || 'No URL'}`)
  lines.push(`    ${date}`)
  if (item.visitCount !== undefined) {
    lines.push(`    Visits: ${item.visitCount}`)
  }
  return lines
}
