<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { shallowRef, watch } from 'vue'
import { colors, type Person } from '../lib/diary'
import AppModal from './AppModal.vue'
import AppIcon from './AppIcon.vue'
const { t } = useI18n()
const props = defineProps<{ people: Person[]; error: string }>()
const emit = defineEmits<{ close: []; save: [person: Person] }>()
const name = shallowRef(''); const color = shallowRef(colors[0]!); const editing = shallowRef<Person | null>(null)
const validation = shallowRef('')
function save() { if (!name.value.trim()) { validation.value = 'nameRequired'; return }; validation.value = ''; emit('save', { id: editing.value?.id || crypto.randomUUID(), name: name.value.trim(), color: color.value, archived: editing.value?.archived || false }) }
watch(()=>props.people,()=>{ name.value = ''; editing.value = null })
function edit(p: Person) { editing.value = p; name.value = p.name; color.value = p.color }
</script>
<template><AppModal :title="t('peopleTitle')" @close="emit('close')"><div class="form-body"><p class="muted">{{ t('peopleDescription') }}</p><div class="manage-people"><div v-for="p in people" :key="p.id" class="manage-person"><span class="avatar" :style="{ color: p.color, backgroundColor: p.color+'20' }">{{ p.name.slice(0,1).toUpperCase() }}</span><span class="grow">{{ p.name }}<small v-if="p.archived" class="block muted">{{ t('archived') }}</small></span><button class="icon-button" :aria-label="t('rename',{name:p.name})" @click="edit(p)"><AppIcon name="edit" :size="17" /></button><button class="text-button" @click="emit('save',{ ...p, archived: !p.archived })">{{ p.archived ? t('restore') : t('archive') }}</button></div></div><form class="profile-form" novalidate @submit.prevent="save"><h3>{{ editing ? t('editPerson') : t('addPerson') }}</h3><label class="field">{{ t('name') }}<input v-model="name" maxlength="40" :placeholder="t('namePlaceholder')" required></label><fieldset><legend>{{ t('profileColor') }}</legend><div class="flex gap-3"><button v-for="c in colors" :key="c" class="color-option" type="button" :style="{ backgroundColor: c }" :aria-label="t('color',{color:c})" :aria-pressed="color === c" @click="color = c"><AppIcon v-if="color === c" name="check" :size="18" /></button></div></fieldset><p v-if="error || validation" role="alert" class="error-message">{{ t(error || validation) }}</p><div class="flex gap-3"><button class="primary-button" type="submit">{{ editing ? t('savePerson') : t('addPerson') }}</button><button v-if="editing" type="button" class="text-button" @click="editing = null; name = ''">{{ t('cancel') }}</button></div></form><p class="small muted">{{ t('archiveNote') }}</p></div></AppModal></template>
