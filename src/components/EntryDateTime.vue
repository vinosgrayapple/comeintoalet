<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { dateKey, fromKey, localInput, shiftPeriod } from '../lib/diary'
import { formatDate, localeCode, weekdays } from '../lib/dateFormats'
import AppIcon from './AppIcon.vue'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const { t, locale } = useI18n()
const calendarOpen = shallowRef(false)
const calendarMonth = shallowRef(props.modelValue.slice(0, 10))
const selectedDate = computed(() => props.modelValue.slice(0, 10))
const hour = computed(() => props.modelValue.slice(11, 13))
const minute = computed(() => props.modelValue.slice(14, 16))
const draftHour = shallowRef(hour.value)
const draftMinute = shallowRef(minute.value)
watch(() => props.modelValue, value => {
  draftHour.value = value.slice(11, 13)
  draftMinute.value = value.slice(14, 16)
})
const today = () => dateKey(new Date())
const dateLabel = computed(() => formatDate(fromKey(selectedDate.value), locale.value))
const monthLabel = computed(() => fromKey(calendarMonth.value).toLocaleDateString(localeCode(locale.value), { month: 'long', year: 'numeric' }))
const nextMonthDisabled = computed(() => shiftPeriod(calendarMonth.value, 'month', 1) > today())
const calendarDays = computed(() => {
  const start = fromKey(calendarMonth.value); start.setDate(1)
  const offset = (start.getDay() + 6) % 7
  const count = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
  return { offset, days: Array.from({ length: count }, (_, i) => {
    const date = new Date(start); date.setDate(i + 1)
    const key = dateKey(date)
    return { key, number: i + 1, disabled: key > today(), label: formatDate(date, locale.value) }
  }) }
})
function setDate(key: string) {
  emit('update:modelValue', `${key}T${hour.value}:${minute.value}`)
  calendarOpen.value = false
}
function setPart(part: 'hour' | 'minute', event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.validity.valid || input.value === '') return
  const value = String(Number(input.value)).padStart(2, '0')
  if (part === 'hour') draftHour.value = value
  else draftMinute.value = value
  emit('update:modelValue', `${selectedDate.value}T${part === 'hour' ? value : hour.value}:${part === 'minute' ? value : minute.value}`)
}
function step(part: 'hour' | 'minute', by: number) {
  const max = part === 'hour' ? 24 : 60
  const value = ((Number(part === 'hour' ? hour.value : minute.value) + by) % max + max) % max
  emit('update:modelValue', `${selectedDate.value}T${part === 'hour' ? String(value).padStart(2, '0') : hour.value}:${part === 'minute' ? String(value).padStart(2, '0') : minute.value}`)
}
function recent(minutes: number) {
  const value = localInput(new Date(Date.now() - minutes * 60_000))
  draftHour.value = value.slice(11, 13)
  draftMinute.value = value.slice(14, 16)
  emit('update:modelValue', value)
}
function toggleCalendar() { calendarMonth.value = selectedDate.value; calendarOpen.value = !calendarOpen.value }
</script>

<template>
  <section class="entry-datetime">
    <div class="entry-date-row">
      <div class="entry-date-label"><AppIcon name="calendar" :size="18" /><div><span>{{ t('date') }}</span><strong><template v-if="selectedDate === today()">{{ t('today') }} · </template>{{ dateLabel }}</strong></div></div>
      <button type="button" class="text-button date-toggle" :aria-expanded="calendarOpen" aria-controls="entry-date-calendar" @click="toggleCalendar">{{ calendarOpen ? t('close') : t('changeDate') }}</button>
    </div>
    <div v-if="calendarOpen" id="entry-date-calendar" class="entry-calendar" :aria-label="t('chooseDate')">
      <div class="entry-calendar-heading"><button class="icon-button" type="button" :aria-label="t('previousMonth')" @click="calendarMonth = shiftPeriod(calendarMonth,'month',-1)"><AppIcon name="left" /></button><strong>{{ monthLabel }}</strong><button class="icon-button" type="button" :aria-label="t('nextMonth')" :disabled="nextMonthDisabled" @click="calendarMonth = shiftPeriod(calendarMonth,'month',1)"><AppIcon name="right" /></button></div>
      <div class="entry-calendar-grid"><span v-for="day in weekdays(locale)" :key="day" class="weekday">{{ day }}</span><span v-for="blank in calendarDays.offset" :key="'blank'+blank" /><button v-for="day in calendarDays.days" :key="day.key" type="button" :aria-label="day.label" :aria-pressed="day.key === selectedDate" :disabled="day.disabled" @click="setDate(day.key)">{{ day.number }}</button></div>
      <button type="button" class="text-button calendar-today" @click="setDate(today())">{{ t('today') }}</button>
    </div>
    <fieldset class="time-picker"><legend>{{ t('time') }} <span class="time-format">24 h</span></legend>
      <div class="time-controls">
        <div class="time-unit"><button type="button" :aria-label="t('incrementHour')" @click="step('hour',1)">+</button><label><span class="sr-only">{{ t('hours') }}</span><input :value="draftHour" type="number" inputmode="numeric" min="0" max="23" step="1" required @input="draftHour = ($event.target as HTMLInputElement).value" @change="setPart('hour',$event)"></label><button type="button" :aria-label="t('decrementHour')" @click="step('hour',-1)">−</button><span>{{ t('hours') }}</span></div>
        <span class="time-separator" aria-hidden="true">:</span>
        <div class="time-unit"><button type="button" :aria-label="t('incrementMinute')" @click="step('minute',1)">+</button><label><span class="sr-only">{{ t('minutes') }}</span><input :value="draftMinute" type="number" inputmode="numeric" min="0" max="59" step="1" required @input="draftMinute = ($event.target as HTMLInputElement).value" @change="setPart('minute',$event)"></label><button type="button" :aria-label="t('decrementMinute')" @click="step('minute',-1)">−</button><span>{{ t('minutes') }}</span></div>
      </div>
      <div class="time-shortcuts"><button type="button" @click="recent(0)"><AppIcon name="clock" :size="15" />{{ t('now') }}</button><button v-for="minutes in [5,15,30]" :key="minutes" type="button" @click="recent(minutes)">{{ t('minutesAgo',{count:minutes}) }}</button></div>
    </fieldset>
  </section>
</template>
