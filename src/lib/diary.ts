export type EntryKind = 'urine' | 'stool' | 'both'
export type Period = 'day' | 'week' | 'month'
export interface Person { id: string; name: string; color: string; archived: boolean }
export interface Entry { id: string; personId: string; kind: EntryKind; at: string; note: string; bristol: number | null; discomfort: boolean }
export interface Diary { version: 1; people: Person[]; entries: Entry[] }
export const kinds: { value: EntryKind; label: string; short: string }[] = [
  { value: 'urine', label: 'Мочеиспускание', short: 'По-маленькому' },
  { value: 'stool', label: 'Стул', short: 'По-большому' },
  { value: 'both', label: 'Оба', short: 'Оба' },
]
export const colors = ['#7870d7', '#5097b4', '#c58469', '#67947b', '#bd75a0']
export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
}
export function localInput(date = new Date()): string { return `${dateKey(date)}T${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}` }
export function fromKey(key: string): Date { return new Date(`${key}T12:00:00`) }
export function range(anchor: string, period: Period): { start: Date; end: Date } {
  const start = fromKey(anchor); start.setHours(0,0,0,0)
  if (period === 'week') start.setDate(start.getDate() - (start.getDay()+6)%7)
  if (period === 'month') start.setDate(1)
  const end = new Date(start)
  if (period === 'month') end.setMonth(end.getMonth()+1)
  else end.setDate(end.getDate() + (period === 'week' ? 7 : 1))
  return { start, end }
}
export function shiftPeriod(anchor: string, period: Period, direction: number): string {
  const date = fromKey(anchor)
  if (period === 'month') { date.setDate(1); date.setMonth(date.getMonth()+direction) }
  else date.setDate(date.getDate() + direction*(period === 'week' ? 7 : 1))
  return dateKey(date)
}
export function filterEntries(entries: readonly Entry[], anchor: string, period: Period, personId = '', kind = ''): Entry[] {
  const { start, end } = range(anchor, period)
  return entries.filter(e => new Date(e.at) >= start && new Date(e.at) < end && (!personId || e.personId === personId) && (!kind || e.kind === kind || (kind !== 'both' && e.kind === 'both'))).sort((a,b)=>b.at.localeCompare(a.at))
}
export function validDiary(value: unknown): value is Diary {
  if (!value || typeof value !== 'object') return false
  const d = value as Diary
  if (d.version !== 1 || !Array.isArray(d.people) || !Array.isArray(d.entries)) return false
  const ids = new Set<string>()
  for (const p of d.people) {
    if (!p || typeof p.id !== 'string' || ids.has(p.id) || !p.id || typeof p.name !== 'string' || !p.name.trim() || p.name.length > 40 || !colors.includes(p.color) || typeof p.archived !== 'boolean') return false
    ids.add(p.id)
  }
  const entryIds = new Set<string>()
  for (const e of d.entries) {
    if (!e || typeof e.id !== 'string' || !e.id || entryIds.has(e.id) || !ids.has(e.personId) || !kinds.some(k=>k.value === e.kind) || typeof e.at !== 'string' || !Number.isFinite(Date.parse(e.at)) || typeof e.note !== 'string' || e.note.length > 1000 || typeof e.discomfort !== 'boolean' || !(e.bristol === null || Number.isInteger(e.bristol) && e.bristol >= 1 && e.bristol <= 7)) return false
    entryIds.add(e.id)
  }
  return true
}
