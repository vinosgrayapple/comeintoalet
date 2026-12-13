import { shallowRef } from 'vue'
interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
export const appVersion = '1.1.1'
export const installPrompt = shallowRef<InstallEvent | null>(null)
export const installAvailable = shallowRef(false)
export const updateAvailable = shallowRef(false)
export const checkingUpdates = shallowRef(false)
export const updateStatus = shallowRef('')
let registration: ServiceWorkerRegistration | undefined
let registrationPromise: Promise<ServiceWorkerRegistration> | undefined
let requestedUpdate = false

window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); installPrompt.value = event as InstallEvent; installAvailable.value = true })
window.addEventListener('appinstalled', () => { installPrompt.value = null; installAvailable.value = false })
export async function installApp() {
  const prompt = installPrompt.value
  if (!prompt) return
  await prompt.prompt(); await prompt.userChoice
  installPrompt.value = null; installAvailable.value = false
}

function observeInstalling(worker: ServiceWorker | null) {
  if (!worker) return
  const changed = () => {
    if (worker.state === 'installed' && navigator.serviceWorker.controller) {
      updateAvailable.value = true
      updateStatus.value = 'updateReady'
    }
    if (['installed', 'activated', 'redundant'].includes(worker.state)) worker.removeEventListener('statechange', changed)
  }
  worker.addEventListener('statechange', changed)
  changed()
}

function ensureRegistration() {
  if (!registrationPromise) {
    registrationPromise = navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    }).then(value => {
      registration = value
      updateAvailable.value = !!value.waiting
      observeInstalling(value.installing)
      value.addEventListener('updatefound', () => observeInstalling(value.installing))
      return value
    }).catch(error => { registrationPromise = undefined; throw error })
  }
  return registrationPromise
}

function installationFinished(worker: ServiceWorker) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error('Installation timed out')), 20_000)
    function finish(error?: Error) {
      clearTimeout(timer)
      worker.removeEventListener('statechange', changed)
      if (error) reject(error)
      else resolve()
    }
    function changed() {
      if (worker.state === 'redundant') finish(new Error('Installation failed'))
      else if (worker.state === 'installed' || worker.state === 'activated') finish()
    }
    worker.addEventListener('statechange', changed)
    changed()
  })
}

export async function checkForUpdates() {
  if (checkingUpdates.value) return
  if (!navigator.onLine) { updateStatus.value = 'updateOffline'; return }
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) { updateStatus.value = 'updateFailed'; return }
  checkingUpdates.value = true
  updateStatus.value = ''
  try {
    const value = await ensureRegistration()
    await value.update()
    if (value.installing) await installationFinished(value.installing)
    updateAvailable.value = updateAvailable.value || !!value.waiting
    updateStatus.value = updateAvailable.value ? 'updateReady' : 'updateCurrent'
  } catch { updateStatus.value = 'updateFailed' }
  finally { checkingUpdates.value = false }
}

export function applyUpdate() {
  if (registration?.waiting) {
    requestedUpdate = true
    registration.waiting.postMessage('SKIP_WAITING')
  } else if (updateAvailable.value) location.reload()
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let hadController = !!navigator.serviceWorker.controller
  let refreshing = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) {
      updateAvailable.value = true
      updateStatus.value = 'updateReady'
      // Forms stay open until the user explicitly applies the update.
      if (requestedUpdate && !refreshing) { refreshing = true; location.reload() }
    }
    hadController = true
  })
  const start = () => { void ensureRegistration().catch(() => { /* Online use remains available. */ }) }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
  const refresh = () => { if (navigator.onLine) void ensureRegistration().then(value => value.update()).catch(() => {}) }
  window.addEventListener('online', refresh)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh() })
}
