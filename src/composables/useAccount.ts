import { shallowRef } from 'vue'
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { auth, firebaseConfigured } from '../services/firebase'

const user = shallowRef<User | null>(null)
const ready = shallowRef(!auth)
const busy = shallowRef(false)
const error = shallowRef('')
if (auth) onAuthStateChanged(auth, value => { user.value = value; ready.value = true }, () => { error.value = 'accountAuthError'; ready.value = true })

async function login(locale: string) {
  if (!auth) { error.value = 'accountNotConfigured'; return }
  if (busy.value) return
  error.value = ''; busy.value = true
  auth.languageCode = locale
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try { await signInWithPopup(auth, provider) }
  catch (reason) {
    const code = (reason as { code?: string }).code
    if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') error.value = code === 'auth/popup-blocked' ? 'accountPopupBlocked' : 'accountAuthError'
  } finally { busy.value = false }
}
async function logout() {
  if (!auth || busy.value) return
  error.value = ''; busy.value = true
  try { await signOut(auth) } catch { error.value = 'accountAuthError' }
  finally { busy.value = false }
}
export function useAccount() { return { user, ready, busy, error, configured: firebaseConfigured, login, logout } }
