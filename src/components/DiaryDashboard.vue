<script setup lang="ts">
import { computed, shallowRef, onMounted, onUnmounted } from 'vue'
import { useDiary } from '../composables/useDiary'
import { dateKey, filterEntries, fromKey, range, shiftPeriod, type Entry, type Period, type Person } from '../lib/diary'
import ProfilePanel from './ProfilePanel.vue'
import PeriodOverview from './PeriodOverview.vue'
import EntryList from './EntryList.vue'
import EntryForm from './EntryForm.vue'
import ProfileManager from './ProfileManager.vue'
import AppIcon from './AppIcon.vue'
import { installPrompt, installAvailable, installApp, updateAvailable, applyUpdate } from '../pwa'
const { people, entries, error, saveEntry, removeEntry, savePerson } = useDiary()
const selected = shallowRef(''); const period = shallowRef<Period>('week'); const anchor = shallowRef(dateKey(new Date())); const kind = shallowRef('')
const formOpen = shallowRef(false); const editing = shallowRef<Entry>(); const profilesOpen = shallowRef(false); const toast = shallowRef(''); const offline = shallowRef(!navigator.onLine)
let toastTimer: ReturnType<typeof setTimeout>
const periods: { value: Period; label: string }[] = [{ value:'day',label:'День' },{ value:'week',label:'Неделя' },{ value:'month',label:'Месяц' }]
const filtered = computed(()=>filterEntries(entries.value,anchor.value,period.value,selected.value,kind.value))
const chartEntries = computed(()=>filterEntries(entries.value,anchor.value,period.value === 'day' ? 'week' : period.value,selected.value,kind.value))
const profileName = computed(()=> people.value.find(p=>p.id === selected.value)?.name || 'Вся семья')
const periodTitle = computed(()=>{
  const { start,end } = range(anchor.value,period.value)
  if(period.value === 'day') return start.toLocaleDateString('ru',{day:'numeric',month:'long',year:'numeric'})
  if(period.value === 'month') return start.toLocaleDateString('ru',{month:'long',year:'numeric'})
  end.setDate(end.getDate()-1)
  return `${start.toLocaleDateString('ru',{day:'numeric',month:'short'})} — ${end.toLocaleDateString('ru',{day:'numeric',month:'short',year:'numeric'})}`
})
const nextDisabled = computed(()=> range(shiftPeriod(anchor.value,period.value,1),period.value).start > new Date())
function notify(message: string) { toast.value = message; clearTimeout(toastTimer); toastTimer = setTimeout(()=>toast.value = '',3500) }
function add() { editing.value = undefined; if(!people.value.some(p=>!p.archived)) { profilesOpen.value = true; return } formOpen.value = true }
function edit(entry: Entry) { editing.value = entry; formOpen.value = true }
function save(entry: Entry) { if(saveEntry(entry)) { formOpen.value = false; notify('Отметка сохранена') } }
function remove(id: string) { if(removeEntry(id)) { formOpen.value = false; notify('Отметка удалена') } }
function personSave(person: Person) { if(savePerson(person)) { if(person.archived && selected.value === person.id) selected.value = ''; notify('Профиль сохранён') } }
function exportData() {
  const blob = new Blob([JSON.stringify({ version:1,people:people.value,entries:entries.value },null,2)],{type:'application/json'})
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `rhythm-${dateKey(new Date())}.json`; a.click(); URL.revokeObjectURL(url)
}
function connection() { offline.value = !navigator.onLine }
onMounted(()=>{ window.addEventListener('online',connection); window.addEventListener('offline',connection) })
onUnmounted(()=>{ clearTimeout(toastTimer); window.removeEventListener('online',connection); window.removeEventListener('offline',connection) })
</script>
<template><div class="app-layout"><ProfilePanel :people="people" :selected="selected" @select="selected = $event" @manage="profilesOpen = true" /><main class="main-content"><header class="topbar"><span class="breadcrumb">Мой дневник <span>/</span> Посещения</span><span class="storage-status"><i class="dot" :class="offline ? 'peach' : 'green'" />{{ offline ? 'Офлайн · данные на устройстве' : 'Данные на устройстве' }}</span></header><div class="page-content"><div v-if="error" role="alert" class="error-message">{{ error }}</div><div v-if="updateAvailable" class="notice">Доступна новая версия <button class="text-button" @click="applyUpdate">Обновить приложение</button></div><div class="page-heading"><div><div class="heading-context"><span class="dot purple" />{{ profileName }}</div><h1>В своём ритме</h1><p>Простые отметки. Понятная история. Забота о себе.</p></div><button class="primary-button new-entry" @click="add"><AppIcon name="plus" />Новая отметка</button></div><div class="period-toolbar"><div class="segmented"><button v-for="p in periods" :key="p.value" :class="{ active: period === p.value }" :aria-pressed="period === p.value" @click="period = p.value">{{ p.label }}</button></div><div class="date-navigation"><button class="icon-button" aria-label="Предыдущий период" @click="anchor = shiftPeriod(anchor,period,-1)"><AppIcon name="left" :size="18" /></button><span>{{ periodTitle }}</span><button class="icon-button" aria-label="Следующий период" :disabled="nextDisabled" @click="anchor = shiftPeriod(anchor,period,1)"><AppIcon name="right" :size="18" /></button><button class="today-button" @click="anchor = dateKey(new Date())">Сегодня</button></div></div><PeriodOverview :anchor="anchor" :period="period" :entries="filtered" :chart-entries="chartEntries" @day="anchor = $event; period = 'day'" /><EntryList :entries="filtered" :people="people" :filter="kind" @filter="kind = $event" @add="add" @edit="edit" /><div class="bottom-note"><AppIcon name="shield" :size="17" /><p>Дневник сохраняется в этом браузере. При очистке данных история удалится.</p><button class="text-button export-button" @click="exportData"><AppIcon name="download" :size="16" />Скачать копию</button></div><section class="install-panel"><span class="install-icon"><AppIcon name="pulse" :size="25" /></span><div><h3>Ваш дневник всегда под рукой</h3><p>{{ installAvailable ? 'Добавьте Ритм на главный экран и пользуйтесь без интернета.' : 'Установите через меню браузера «На главный экран». На iPhone: «Поделиться» → «На экран Домой».' }}</p></div><button v-if="installAvailable && installPrompt" class="secondary-button" @click="installApp">Установить</button><span v-else class="offline-badge">Работает офлайн</span></section><footer class="page-footer"><span>Маленькие отметки — больше внимания к себе.</span><span>Ритм</span></footer></div></main><EntryForm v-if="formOpen" :people="people" :entry="editing" :person-id="selected" :date="anchor > dateKey(new Date()) ? dateKey(new Date()) : anchor" :error="error" @close="formOpen = false" @save="save" @remove="remove" /><ProfileManager v-if="profilesOpen" :people="people" :error="error" @close="profilesOpen = false" @save="personSave" /><div v-if="toast" class="toast" role="status"><AppIcon name="check" :size="18" />{{ toast }}</div></div></template>
