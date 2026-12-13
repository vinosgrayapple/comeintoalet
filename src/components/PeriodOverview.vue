<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { dateKey, fromKey, range, type Entry, type Period } from '../lib/diary'
import { formatDate, localeCode, weekdays } from '../lib/dateFormats'
import AppIcon from './AppIcon.vue'
const { t, locale } = useI18n()
const props = defineProps<{ anchor: string; period: Period; entries: Entry[]; chartEntries: Entry[] }>()
defineEmits<{ day: [key: string] }>()
const days = computed(()=>{
  const { start, end } = range(props.anchor, props.period === 'day' ? 'week' : props.period)
  const result = []; const cursor = new Date(start)
  while(cursor < end) {
    const key = dateKey(cursor); const entries = props.chartEntries.filter(e=>dateKey(new Date(e.at)) === key)
    result.push({ key, number: cursor.getDate(), weekday: cursor.toLocaleDateString(localeCode(locale.value),{ weekday: 'short' }), total: entries.length, urine: entries.filter(e=>e.kind !== 'stool').length, stool: entries.filter(e=>e.kind !== 'urine').length, today: key === dateKey(new Date()), future: key > dateKey(new Date()) }); cursor.setDate(cursor.getDate()+1)
  }
  return result
})
const offset = computed(()=> (fromKey(days.value[0]!.key).getDay()+6)%7)
const maximum = computed(()=>Math.max(4,...days.value.map(d=>d.total)))
const urine = computed(()=>props.entries.filter(e=>e.kind !== 'stool').length)
const stool = computed(()=>props.entries.filter(e=>e.kind !== 'urine').length)
</script>
<template><section class="overview panel"><div class="section-heading"><h2>{{ period === 'month' ? t('calendarTitle') : t('weekRhythm') }}</h2><div class="legend"><span><i class="dot blue" />{{ t('urine') }}</span><span><i class="dot peach" />{{ t('stool') }}</span></div></div><div v-if="period === 'month'" class="month-grid"><span v-for="d in weekdays(locale)" :key="d" class="weekday">{{ d }}</span><span v-for="n in offset" :key="'blank'+n" /><button v-for="day in days" :key="day.key" class="month-day" :class="{ today: day.today, future: day.future }" :disabled="day.future" :aria-label="t('visitsOnDate',{date:formatDate(fromKey(day.key),locale),count:day.total})" @click="$emit('day',day.key)"><span>{{ day.number }}</span><small v-if="day.total">{{ day.total }} <AppIcon name="pulse" :size="12" /></small></button></div><div v-else class="week-chart"><button v-for="day in days" :key="day.key" class="chart-day" :class="{ today: day.today, 'selected-day': period === 'day' && day.key === anchor }" :disabled="day.future" :aria-label="t('visitsOnDate',{date:formatDate(fromKey(day.key),locale),count:day.total})" @click="$emit('day',day.key)"><span class="chart-count">{{ day.total || '—' }}</span><span class="bar-area"><span v-if="day.total" class="bar" :style="{ height: `${Math.max(8,day.total/maximum*100)}%` }"><span class="bar-stool" :style="{ flex: day.stool }" /><span class="bar-urine" :style="{ flex: day.urine }" /></span><span v-else class="empty-bar" /></span><span class="day-number">{{ day.number }}</span><span class="day-label">{{ day.weekday }}</span><span v-if="day.today" class="today-label">{{ t('todayLower') }}</span></button></div><div class="overview-summary"><span><strong>{{ entries.length }}</strong> {{ t(period === 'day' ? 'summaryDay' : period === 'week' ? 'summaryWeek' : 'summaryMonth') }}</span><div class="summary-types"><span><AppIcon name="drop" :size="16" />{{ urine }}</span><span><AppIcon name="stool" :size="16" />{{ stool }}</span></div></div></section></template>
