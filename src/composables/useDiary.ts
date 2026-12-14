import { computed, onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import { validDiary, type Diary, type Entry, type Person } from '../lib/diary'
import { emptyAccount, enqueue, overlay, validAccount, type AccountDiary, type CloudTransport, type Mutation } from '../lib/cloudDiary'
const guestKey = 'rhythm-diary-v1'

export function useDiary(account: Ref<{ uid: string } | null>, authReady: Ref<boolean>, cloud: CloudTransport) {
  const error = shallowRef('')
  const syncStatus = shallowRef('local')
  const accountState = shallowRef<AccountDiary>(emptyAccount())
  const state = shallowRef<Diary>({ version: 1, people: [], entries: [] })
  const guest = shallowRef<Diary | null>(null)
  let key = guestKey
  let snapshot: string | null = null
  let blocked = false
  let epoch = 0
  let syncing = false
  let latestRemote: Diary | null = null
  let unsubscribe: (() => void) | undefined

  function defaultDiary(): Diary { return { version: 1, people: [{ id: crypto.randomUUID(), name: 'Я', color: '#7870d7', archived: false }], entries: [] } }
  function store(diary: Diary, envelope = accountState.value): boolean {
    if (blocked || !authReady.value) return false
    try {
      if (localStorage.getItem(key) !== snapshot) { error.value = 'conflictError'; return false }
      const next = { ...envelope, diary }
      if (account.value && !validAccount(next)) { error.value = 'writeError'; return false }
      const serialized = JSON.stringify(account.value ? next : diary)
      localStorage.setItem(key, serialized)
      snapshot = serialized; state.value = diary; accountState.value = next; error.value = ''
      return true
    } catch { error.value = 'writeError'; return false }
  }
  function commit(diary: Diary, mutation: Mutation): boolean {
    if (!validDiary(diary)) return false
    const next = account.value ? { ...accountState.value, queue: enqueue(accountState.value.queue, mutation) } : accountState.value
    if (!store(diary, next)) return false
    if (account.value) { syncStatus.value = 'pending'; void sync() }
    return true
  }
  function saveEntry(entry: Entry) {
    return commit({ ...state.value, entries: [...state.value.entries.filter(e => e.id !== entry.id), entry] }, { operationId: crypto.randomUUID(), collection: 'entries', id: entry.id, value: entry })
  }
  function removeEntry(id: string) {
    return commit({ ...state.value, entries: state.value.entries.filter(e => e.id !== id) }, { operationId: crypto.randomUUID(), collection: 'entries', id, value: null })
  }
  function savePerson(person: Person) {
    return commit({ ...state.value, people: [...state.value.people.filter(p => p.id !== person.id), person] }, { operationId: crypto.randomUUID(), collection: 'people', id: person.id, value: person })
  }
  async function sync() {
    const uid = account.value?.uid
    if (!uid || !authReady.value || syncing || blocked) return
    if (!navigator.onLine) { syncStatus.value = 'pending'; return }
    const run = epoch
    syncing = true; syncStatus.value = 'syncing'
    try {
      const loaded = latestRemote || await cloud.read(uid)
      if (run !== epoch) return
      const remote = latestRemote || loaded
      if (!validDiary(remote)) throw new Error('Invalid cloud data')
      const merged = overlay(remote, accountState.value.queue)
      if (!validDiary(merged) || !store(merged)) throw new Error('Could not save cloud snapshot')
      if (!merged.people.length && !guest.value) {
        const person = { ...defaultDiary().people[0]!, id: 'self' }
        if (!savePerson(person)) throw new Error('Could not create default person')
      }
      while (accountState.value.queue.length && navigator.onLine) {
        const mutation = accountState.value.queue[0]!
        await cloud.write(uid, mutation)
        if (run !== epoch) return
        const next = { ...accountState.value, queue: accountState.value.queue.filter(item => item.operationId !== mutation.operationId) }
        if (!store(state.value, next)) throw new Error('Could not acknowledge cloud write')
      }
      syncStatus.value = accountState.value.queue.length ? 'pending' : 'synced'
    } catch { if (run === epoch) syncStatus.value = 'error' }
    finally { if (run === epoch) syncing = false }
  }
  function importGuest(): boolean {
    if (!account.value || !guest.value || accountState.value.importedGuest) return false
    let queue = [...accountState.value.queue]
    for (const person of guest.value.people) {
      if (!state.value.people.some(item => item.id === person.id)) queue = enqueue(queue, { operationId: crypto.randomUUID(), collection: 'people', id: person.id, value: person })
    }
    for (const entry of guest.value.entries) {
      if (!state.value.entries.some(item => item.id === entry.id)) queue = enqueue(queue, { operationId: crypto.randomUUID(), collection: 'entries', id: entry.id, value: entry })
    }
    const diary = overlay(state.value, queue)
    if (!validDiary(diary) || !store(diary, { ...accountState.value, queue, importedGuest: true })) return false
    syncStatus.value = 'pending'; void sync(); return true
  }
  watch(() => [account.value?.uid, authReady.value] as const, ([uid, ready]) => {
    unsubscribe?.(); unsubscribe = undefined; latestRemote = null
    epoch++; syncing = false; blocked = false; snapshot = null; error.value = ''
    accountState.value = emptyAccount(); state.value = { version: 1, people: [], entries: [] }
    if (!ready) { syncStatus.value = 'loading'; return }
    key = uid ? `rhythm-account-v1:${uid}` : guestKey
    try {
      const guestRaw = localStorage.getItem(guestKey)
      let candidate: unknown = null
      try { candidate = guestRaw ? JSON.parse(guestRaw) : null } catch { /* An unreadable guest diary must not block an existing cloud account. */ }
      guest.value = validDiary(candidate) ? candidate : null
      snapshot = localStorage.getItem(key)
      if (uid) {
        if (snapshot) {
          const parsed: unknown = JSON.parse(snapshot)
          if (!validAccount(parsed)) throw new Error('Invalid local account data')
          accountState.value = parsed; state.value = parsed.diary
        }
        syncStatus.value = 'pending'
        const run = epoch
        unsubscribe = cloud.subscribe?.(uid, remote => {
          if (run !== epoch || blocked || !validDiary(remote)) return
          latestRemote = remote
          const merged = overlay(remote, accountState.value.queue)
          if (!validDiary(merged) || !store(merged)) return
          if (!syncing) {
            syncStatus.value = accountState.value.queue.length ? 'pending' : 'synced'
            if (accountState.value.queue.length) void sync()
          }
        }, () => { if (run === epoch) syncStatus.value = 'error' })
        void sync()
      } else {
        if (snapshot && !guest.value) throw new Error('Invalid guest data')
        state.value = guest.value || defaultDiary(); syncStatus.value = 'local'
      }
    } catch { blocked = true; error.value = 'readError'; syncStatus.value = 'error' }
  }, { immediate: true })
  const onVisible = () => { if (document.visibilityState === 'visible') void sync() }
  const timer = setInterval(() => {
    if (!cloud.subscribe || accountState.value.queue.length) onVisible()
  }, 30_000)
  window.addEventListener('online', onVisible)
  document.addEventListener('visibilitychange', onVisible)
  onScopeDispose(() => { epoch++; unsubscribe?.(); clearInterval(timer); window.removeEventListener('online', onVisible); document.removeEventListener('visibilitychange', onVisible) })
  return {
    people: computed(() => state.value.people), entries: computed(() => state.value.entries), error,
    syncStatus, pendingCount: computed(() => accountState.value.queue.length),
    guestEntries: computed(() => guest.value?.entries.length || 0),
    canImportGuest: computed(() => !!account.value && !!guest.value && !accountState.value.importedGuest && !!(guest.value.entries.length || guest.value.people.length)),
    saveEntry, removeEntry, savePerson, sync, importGuest,
  }
}
