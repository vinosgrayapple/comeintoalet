<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { dateKey, kinds, type Entry, type Person } from '../lib/diary'
import { formatDate, formatTime, localeCode } from '../lib/dateFormats'
import AppIcon from './AppIcon.vue'
import AppSelect from './AppSelect.vue'
const { t, locale } = useI18n()
const props = defineProps<{ entries: Entry[]; people: Person[]; filter: string }>()
defineEmits<{ edit: [entry: Entry]; add: []; filter: [value: string] }>()
const filterOptions = computed(() => [{ value: '', label: t('allTypes'), icon: 'pulse' }, ...kinds.map(k => ({ value: k.value, label: t(k.label), icon: k.value === 'urine' ? 'drop' : k.value === 'stool' ? 'stool' : 'pulse' }))])
const groups = computed(()=>{
  const map = new Map<string,Entry[]>()
  for (const entry of props.entries) { const key = dateKey(new Date(entry.at)); const list = map.get(key) || []; list.push(entry); map.set(key,list) }
  return [...map].map(([key,entries])=>({ key, entries, label: key === dateKey(new Date()) ? t('today') : new Date(key+'T12:00:00').toLocaleDateString(localeCode(locale.value),{ day:'numeric',month:'long',weekday:'long' }) }))
})
function person(id: string) { return props.people.find(p=>p.id === id)! }
</script>
<template><section class="entries-section"><div class="section-heading entry-heading"><h2>{{ t('history') }} <span class="count-badge">{{ entries.length }}</span></h2><AppSelect :model-value="filter" :label="t('visitType')" :options="filterOptions" compact @update:model-value="$emit('filter',$event)" /></div><div v-if="!entries.length" class="empty-state panel"><div class="empty-icon"><AppIcon name="leaf" :size="30" /></div><h3>{{ t('emptyTitle') }}</h3><p>{{ t('emptyLine1') }}<br>{{ t('emptyLine2') }}</p><button class="secondary-button" @click="$emit('add')"><AppIcon name="plus" :size="17" />{{ t('addEntry') }}</button></div><div v-for="group in groups" :key="group.key" class="entry-group"><h3 class="date-heading">{{ group.label }}<span>{{ formatDate(new Date(group.key+'T12:00:00'),locale) }}</span></h3><div class="panel entry-rows"><button v-for="entry in group.entries" :key="entry.id" class="entry-row" @click="$emit('edit',entry)"><span class="event-icon" :class="entry.kind"><AppIcon :name="entry.kind === 'urine' ? 'drop' : entry.kind === 'stool' ? 'stool' : 'pulse'" :size="22" /></span><span class="entry-info"><strong>{{ t(entry.kind) }}</strong><span class="entry-meta"><i class="dot" :style="{ backgroundColor: person(entry.personId).color }" />{{ person(entry.personId).name }}<span v-if="entry.bristol"> · {{ t('type') }} {{ entry.bristol }}</span><span v-if="entry.discomfort"> · {{ t('discomfort') }}</span></span><span v-if="entry.note" class="entry-note">{{ entry.note }}</span></span><time :datetime="entry.at">{{ formatTime(new Date(entry.at),locale) }}</time><AppIcon name="edit" :size="16" class="entry-edit" /></button></div></div></section></template>
