import { validDiary, type Diary, type Entry, type Person } from './diary'

export type Mutation = { operationId: string; collection: 'people' | 'entries'; id: string; value: Person | Entry | null }
export interface AccountDiary { version: 1; diary: Diary; queue: Mutation[]; importedGuest: boolean }
export interface CloudTransport {
  read(uid: string): Promise<Diary>
  write(uid: string, mutation: Mutation): Promise<void>
  subscribe?(uid: string, change: (diary: Diary) => void, error: () => void): () => void
}
export function emptyAccount(): AccountDiary {
  return { version: 1, diary: { version: 1, people: [], entries: [] }, queue: [], importedGuest: false }
}
export function enqueue(queue: Mutation[], mutation: Mutation): Mutation[] {
  return [...queue.filter(item => item.collection !== mutation.collection || item.id !== mutation.id), mutation]
}
export function overlay(remote: Diary, queue: Mutation[]): Diary {
  const people = new Map(remote.people.map(person => [person.id, person]))
  const entries = new Map(remote.entries.map(entry => [entry.id, entry]))
  for (const mutation of queue) {
    if (mutation.collection === 'people') {
      if (mutation.value) people.set(mutation.id, mutation.value as Person)
      else people.delete(mutation.id)
    } else {
      if (mutation.value) entries.set(mutation.id, mutation.value as Entry)
      else entries.delete(mutation.id)
    }
  }
  return { version: 1, people: [...people.values()], entries: [...entries.values()] }
}
export function validAccount(value: unknown): value is AccountDiary {
  if (!value || typeof value !== 'object') return false
  const account = value as AccountDiary
  return account.version === 1 && validDiary(account.diary) && typeof account.importedGuest === 'boolean' && Array.isArray(account.queue) && account.queue.every(item => {
    if (!item || !['people', 'entries'].includes(item.collection) || typeof item.id !== 'string' || !/^[\w-]{1,128}$/.test(item.id) || typeof item.operationId !== 'string') return false
    if (item.value === null) return item.collection === 'entries'
    return item.value?.id === item.id && (item.collection === 'people'
      ? validDiary({ version: 1, people: [item.value], entries: [] })
      : validDiary({ version: 1, people: account.diary.people, entries: [item.value] }))
  })
}
