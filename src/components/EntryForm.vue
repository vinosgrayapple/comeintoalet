<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { reactive, shallowRef, computed } from 'vue'
import { kinds, localInput, type Entry, type EntryKind, type Person } from '../lib/diary'
import AppModal from './AppModal.vue'
import AppIcon from './AppIcon.vue'
import EntryDateTime from './EntryDateTime.vue'
import AppSelect from './AppSelect.vue'
const { t } = useI18n()
const props = defineProps<{ people: Person[]; entry?: Entry; personId: string; error: string }>()
const emit = defineEmits<{ close: []; save: [entry: Entry]; remove: [id: string] }>()
const available = computed(()=>props.people.filter(p=>!p.archived || p.id === props.entry?.personId))
const form = reactive({ personId: props.entry?.personId || props.personId || available.value[0]?.id || '', kind: props.entry?.kind || 'urine' as EntryKind, at: props.entry ? localInput(new Date(props.entry.at)) : localInput(), note: props.entry?.note || '', bristol: props.entry?.bristol || null as number | null, discomfort: props.entry?.discomfort || false })
const personOptions = computed(() => available.value.map(p => ({ value: p.id, label: p.name, color: p.color })))
const bristolOptions = computed(() => [{ value: null as number | null, label: t('unspecified') }, ...Array.from({ length: 7 }, (_, i) => ({ value: i + 1, label: `${t('type')} ${i + 1}`, description: t('bristol' + (i + 1)) }))])
const validation = shallowRef('')
const deleting = shallowRef(false)
function submit(event: Event) {
  if (!form.personId || !available.value.some(p=>p.id === form.personId)) { validation.value = 'choosePersonError'; return }
  const date = new Date(form.at)
  if (!(event.target as HTMLFormElement).checkValidity() || !form.at || !Number.isFinite(date.getTime()) || date > new Date()) { validation.value = 'dateError'; return }
  validation.value = ''
  emit('save', { id: props.entry?.id || crypto.randomUUID(), personId: form.personId, kind: form.kind, at: date.toISOString(), note: form.note.trim(), bristol: form.kind === 'urine' ? null : form.bristol, discomfort: form.discomfort })
}
</script>
<template><AppModal :title="entry ? t('editEntry') : t('newEntry')" @close="emit('close')"><form class="form-body" novalidate @submit.prevent="submit"><div class="field"><span>{{ t('forWhom') }}</span><AppSelect v-model="form.personId" :label="t('forWhom')" :options="personOptions" :placeholder="t('choosePerson')" /></div><fieldset><legend>{{ t('visitType') }}</legend><div class="kind-options"><button v-for="k in kinds" :key="k.value" type="button" :class="{ chosen: form.kind === k.value }" :aria-pressed="form.kind === k.value" @click="form.kind = k.value"><AppIcon :name="k.value === 'urine' ? 'drop' : k.value === 'stool' ? 'stool' : 'pulse'" />{{ t(k.short) }}</button></div></fieldset><EntryDateTime v-model="form.at" /><div v-if="form.kind !== 'urine'" class="field"><span>{{ t('consistency') }} <span class="optional">{{ t('optional') }}</span></span><AppSelect v-model="form.bristol" :label="t('consistency')" :options="bristolOptions" /></div><label class="checkbox-field"><input v-model="form.discomfort" type="checkbox">{{ t('discomfortCheckbox') }}</label><label class="field">{{ t('note') }} <span class="optional">{{ t('optional') }}</span><textarea v-model="form.note" maxlength="1000" rows="3" :placeholder="t('notePlaceholder')" /></label><p v-if="validation || error" role="alert" class="error-message">{{ t(validation || error) }}</p><div class="form-actions" :class="{ 'confirm-delete': deleting }"><button v-if="entry && !deleting" type="button" class="danger-link" @click="deleting = true">{{ t('delete') }}</button><template v-if="deleting"><strong class="confirm-delete-title">{{ t('confirmDelete') }}</strong><button type="button" class="danger-button" @click="emit('remove',entry!.id)">{{ t('yesDelete') }}</button><button type="button" class="secondary-button" @click="deleting = false">{{ t('cancel') }}</button></template><button v-else class="primary-button ml-auto" type="submit"><AppIcon name="check" :size="18" />{{ t('saveEntry') }}</button></div></form></AppModal></template>
