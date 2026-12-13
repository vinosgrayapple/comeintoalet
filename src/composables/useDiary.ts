import { computed, shallowRef } from 'vue'
import { validDiary, type Diary, type Entry, type Person } from '../lib/diary'
const key = 'rhythm-diary-v1'
export function useDiary() {
  const error = shallowRef('')
  let snapshot: string | null = null
  let blocked = false
  const state = shallowRef<Diary>({ version: 1, people: [{ id: crypto.randomUUID(), name: 'Я', color: '#7870d7', archived: false }], entries: [] })
  try {
    snapshot = localStorage.getItem(key)
    if (snapshot) {
      const parsed: unknown = JSON.parse(snapshot)
      if (!validDiary(parsed)) throw new Error('invalid')
      state.value = parsed
    }
  } catch { blocked = true; error.value = 'Не удалось прочитать дневник. Существующие данные сохранены без изменений. Проверьте доступ к хранилищу браузера.' }
  function commit(next: Diary): boolean {
    if (blocked) return false
    try {
      if (localStorage.getItem(key) !== snapshot) { error.value = 'Дневник изменён в другой вкладке. Обновите страницу перед сохранением.'; return false }
      const serialized = JSON.stringify(next)
      localStorage.setItem(key, serialized)
      snapshot = serialized; state.value = next; error.value = ''; return true
    } catch { error.value = 'Не удалось сохранить. Проверьте свободное место и разрешение на хранение данных, затем повторите.'; return false }
  }
  function saveEntry(entry: Entry) {
    const next = { ...state.value, entries: [...state.value.entries.filter(e=>e.id !== entry.id), entry] }
    return validDiary(next) && commit(next)
  }
  function removeEntry(id: string) { return commit({ ...state.value, entries: state.value.entries.filter(e=>e.id !== id) }) }
  function savePerson(person: Person) {
    const next = { ...state.value, people: [...state.value.people.filter(p=>p.id !== person.id), person] }
    return validDiary(next) && commit(next)
  }
  return { people: computed(()=>state.value.people), entries: computed(()=>state.value.entries), error, saveEntry, removeEntry, savePerson }
}
