import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs, getFirestore, onSnapshot, setDoc } from 'firebase/firestore'
import config from '../firebase-config.json'
import { validDiary, type Diary, type Entry, type Person } from '../lib/diary'
import type { CloudTransport } from '../lib/cloudDiary'

const options = config as FirebaseOptions
export const firebaseConfigured = !!(options.apiKey && options.authDomain && options.projectId && options.appId)
const app = firebaseConfigured ? initializeApp(options) : null
export const auth = app ? getAuth(app) : null
const database = app ? getFirestore(app) : null
export const transport: CloudTransport = {
  async read(uid) {
    if (!database) throw new Error('Firebase is not configured')
    const [people, entries] = await Promise.all(['people', 'entries'].map(name => getDocs(collection(database, 'users', uid, name))))
    const diary: Diary = { version: 1, people: people!.docs.map(item => item.data() as Person), entries: entries!.docs.map(item => item.data() as Entry) }
    if (!validDiary(diary)) throw new Error('Invalid cloud diary')
    return diary
  },
  async write(uid, mutation) {
    if (!database || auth?.currentUser?.uid !== uid) throw new Error('Account changed')
    const reference = doc(database, 'users', uid, mutation.collection, mutation.id)
    if (mutation.value === null) await deleteDoc(reference)
    else await setDoc(reference, mutation.value)
  },
  subscribe(uid, change, error) {
    if (!database) return () => {}
    let people: Person[] | null = null
    let entries: Entry[] | null = null
    const emit = () => {
      if (!people || !entries) return
      const diary: Diary = { version: 1, people, entries }
      // Separate collection events can briefly arrive out of order.
      if (validDiary(diary)) change(diary)
    }
    const stopPeople = onSnapshot(collection(database, 'users', uid, 'people'), { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) return
      people = snapshot.docs.map(item => item.data() as Person); emit()
    }, error)
    const stopEntries = onSnapshot(collection(database, 'users', uid, 'entries'), { includeMetadataChanges: true }, snapshot => {
      if (snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) return
      entries = snapshot.docs.map(item => item.data() as Entry); emit()
    }, error)
    return () => { stopPeople(); stopEntries() }
  },
}
