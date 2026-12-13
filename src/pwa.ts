import { shallowRef } from 'vue'
interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
export const installPrompt = shallowRef<InstallEvent | null>(null)
export const installAvailable = shallowRef(false)
export const updateAvailable = shallowRef(false)
let registration: ServiceWorkerRegistration | undefined
let requestedUpdate = false
window.addEventListener('beforeinstallprompt',event=> { event.preventDefault(); installPrompt.value = event as InstallEvent; installAvailable.value = true })
window.addEventListener('appinstalled',()=>{ installPrompt.value = null; installAvailable.value = false })
export async function installApp() { const prompt = installPrompt.value; if(!prompt) return; await prompt.prompt(); await prompt.userChoice; installPrompt.value = null; installAvailable.value = false }
export function applyUpdate() { requestedUpdate = true; registration?.waiting?.postMessage('SKIP_WAITING') }
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  let refreshing = false
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(requestedUpdate && !refreshing) { refreshing = true; location.reload() } })
  window.addEventListener('load',async()=>{
    try {
      registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`,{scope:import.meta.env.BASE_URL})
      updateAvailable.value = !!registration.waiting
      registration.addEventListener('updatefound',()=>{
        const worker = registration?.installing
        worker?.addEventListener('statechange',()=>{ if(worker.state === 'installed' && navigator.serviceWorker.controller) updateAvailable.value = true })
      })
    } catch { /* App remains usable online if service workers are unavailable. */ }
  })
}
