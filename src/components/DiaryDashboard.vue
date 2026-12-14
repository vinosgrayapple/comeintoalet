<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed, shallowRef, onMounted, onUnmounted, watch } from 'vue'
import { useDiary } from '../composables/useDiary'
import { useAccount } from '../composables/useAccount'
import { transport } from '../services/firebase'
import AccountPanel from './AccountPanel.vue'
import AccountAvatar from './AccountAvatar.vue'
import { dateKey, filterEntries, range, shiftPeriod, type Entry, type Period, type Person } from '../lib/diary'
import { formatDate, localeCode } from '../lib/dateFormats'
import ProfilePanel from './ProfilePanel.vue'
import PeriodOverview from './PeriodOverview.vue'
import EntryList from './EntryList.vue'
import EntryForm from './EntryForm.vue'
import ProfileManager from './ProfileManager.vue'
import AppIcon from './AppIcon.vue'
import LanguageMenu from './LanguageMenu.vue'
import { installPrompt, installAvailable, installApp, updateAvailable, applyUpdate, appVersion, checkingUpdates, updateStatus, checkForUpdates } from '../pwa'
const { t, locale } = useI18n()
const baseUrl = import.meta.env.BASE_URL
const { user: account, ready: accountReady } = useAccount()
const { people, entries, error, saveEntry, removeEntry, savePerson, syncStatus, pendingCount, canImportGuest, guestEntries, importGuest, sync } = useDiary(account, accountReady, transport)
const accountOpen = shallowRef(false)
const selected = shallowRef(''); const period = shallowRef<Period>('day'); const anchor = shallowRef(dateKey(new Date())); const kind = shallowRef('')
const formOpen = shallowRef(false); const editing = shallowRef<Entry>(); const profilesOpen = shallowRef(false); const toast = shallowRef(''); const offline = shallowRef(!navigator.onLine)
watch(() => account.value?.uid, () => { selected.value = ''; formOpen.value = false; profilesOpen.value = false })
let toastTimer: ReturnType<typeof setTimeout>
const periods = computed<{ value: Period; label: string }[]>(()=>[{ value:'day',label:t('day') },{ value:'week',label:t('week') },{ value:'month',label:t('month') }])
const filtered = computed(()=>filterEntries(entries.value,anchor.value,period.value,selected.value,kind.value))
const chartEntries = computed(()=>filterEntries(entries.value,anchor.value,period.value === 'day' ? 'week' : period.value,selected.value,kind.value))
const profileName = computed(()=> people.value.find(p=>p.id === selected.value)?.name || t('allFamily'))
const periodTitle = computed(()=>{
  const { start,end } = range(anchor.value,period.value)
  if(period.value === 'day') return formatDate(start,locale.value)
  if(period.value === 'month') return start.toLocaleDateString(localeCode(locale.value),{month:'long',year:'numeric'})
  end.setDate(end.getDate()-1)
  return `${formatDate(start,locale.value)} — ${formatDate(end,locale.value)}`
})
const nextDisabled = computed(()=> range(shiftPeriod(anchor.value,period.value,1),period.value).start > new Date())
function notify(message: string) { toast.value = message; clearTimeout(toastTimer); toastTimer = setTimeout(()=>toast.value = '',3500) }
function add() { if (!accountReady.value) return; editing.value = undefined; if(!people.value.some(p=>!p.archived)) { profilesOpen.value = true; return } formOpen.value = true }
function edit(entry: Entry) { if (!accountReady.value) return; editing.value = entry; formOpen.value = true }
function save(entry: Entry) { if(saveEntry(entry)) { anchor.value = dateKey(new Date(entry.at)); formOpen.value = false; notify(t('savedEntry')) } }
function remove(id: string) { if(removeEntry(id)) { formOpen.value = false; notify(t('deletedEntry')) } }
function personSave(person: Person) { if(savePerson(person)) { if(person.archived && selected.value === person.id) selected.value = ''; notify(t('savedPerson')) } }
function exportData() {
  const blob = new Blob([JSON.stringify({ version:1,people:people.value,entries:entries.value },null,2)],{type:'application/json'})
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `rhythm-${dateKey(new Date())}.json`; a.click(); URL.revokeObjectURL(url)
}
function connection() { offline.value = !navigator.onLine }
onMounted(()=>{ window.addEventListener('online',connection); window.addEventListener('offline',connection) })
onUnmounted(()=>{ clearTimeout(toastTimer); window.removeEventListener('online',connection); window.removeEventListener('offline',connection) })
</script>
<template><div class="app-layout"><header class="topbar"><span class="breadcrumb">{{ t('myDiary') }} <span>/</span> {{ t('visits') }}</span><div class="topbar-actions"><LanguageMenu /><button class="account-trigger" :class="{ 'is-guest': !account }" type="button" :aria-label="t('accountTitle')" @click="accountOpen = true"><AccountAvatar v-if="account" class="account-trigger-avatar" :user="account" /><template v-else><AppIcon name="people" :size="18" /><span>{{ t('accountSignIn') }}</span></template></button><span class="storage-status"><i class="dot" :class="offline ? 'peach' : 'green'" />{{ account ? t('sync_' + syncStatus) : (offline ? t('offlineStatus') : t('storageStatus')) }}</span></div></header><ProfilePanel :people="people" :selected="selected" @select="selected = $event" @manage="profilesOpen = true" /><main class="main-content"><div class="page-content"><div v-if="error" role="alert" class="error-message">{{ t(error) }}</div><div v-if="updateAvailable" class="notice">{{ t('updateAvailable') }} <button class="text-button" @click="applyUpdate">{{ t('updateApp') }}</button></div><div v-if="account && canImportGuest" class="notice account-import-notice"><span>{{ t('accountImportTitle') }}</span><button type="button" class="text-button" @click="accountOpen = true">{{ t('accountOpenProfile') }}</button></div><div class="page-heading"><div><div class="heading-context"><span class="dot purple" />{{ profileName }}</div><h1>{{ t('headline') }}</h1><p>{{ t('subtitle') }}</p></div><button class="primary-button new-entry" :disabled="!accountReady" @click="add"><AppIcon name="plus" />{{ t('newEntry') }}</button></div><div class="period-toolbar"><div class="segmented"><button v-for="p in periods" :key="p.value" :class="{ active: period === p.value }" :aria-pressed="period === p.value" @click="period = p.value">{{ p.label }}</button></div><div class="date-navigation"><button class="icon-button" :aria-label="t('previousPeriod')" @click="anchor = shiftPeriod(anchor,period,-1)"><AppIcon name="left" :size="18" /></button><span>{{ periodTitle }}</span><button class="icon-button" :aria-label="t('nextPeriod')" :disabled="nextDisabled" @click="anchor = shiftPeriod(anchor,period,1)"><AppIcon name="right" :size="18" /></button><button class="today-button" @click="anchor = dateKey(new Date())">{{ t('today') }}</button></div></div><PeriodOverview :anchor="anchor" :period="period" :entries="filtered" :chart-entries="chartEntries" @day="anchor = $event; period = 'day'" /><EntryList :entries="filtered" :people="people" :filter="kind" @filter="kind = $event" @add="add" @edit="edit" /><div class="bottom-note"><AppIcon name="shield" :size="17" /><p>{{ account ? t('accountStorageWarning') : t('storageWarning') }}</p><button class="text-button export-button" @click="exportData"><AppIcon name="download" :size="16" />{{ t('downloadBackup') }}</button></div><section class="install-panel"><span class="install-icon"><img :src="`${baseUrl}brand-mark.svg`" alt="" width="44" height="44"></span><div><h3>{{ t('installTitle') }}</h3><p>{{ installAvailable ? t('installPrompt') : t('installInstructions') }}</p></div><button v-if="installAvailable && installPrompt" class="secondary-button" @click="installApp">{{ t('install') }}</button><span v-else class="offline-badge">{{ t('worksOffline') }}</span></section><p v-if="updateStatus" class="release-status" role="status">{{ t(updateStatus) }}</p><footer class="page-footer"><span>{{ t('footer') }}</span><div class="release-controls"><span class="app-version">v{{ appVersion }}</span><button type="button" class="text-button" :disabled="checkingUpdates" @click="checkForUpdates">{{ checkingUpdates ? t('checkingUpdates') : t('checkUpdates') }}</button></div></footer></div></main><AccountPanel v-if="accountOpen" :sync-status="syncStatus" :pending-count="pendingCount" :can-import="canImportGuest" :guest-entries="guestEntries" @close="accountOpen = false" @import-guest="importGuest" @retry="sync" /><EntryForm v-if="formOpen" :people="people" :entry="editing" :person-id="selected" :error="error" @close="formOpen = false" @save="save" @remove="remove" /><ProfileManager v-if="profilesOpen" :people="people" :error="error" @close="profilesOpen = false" @save="personSave" /><div v-if="toast" class="toast" role="status"><AppIcon name="check" :size="18" />{{ toast }}</div></div></template>
