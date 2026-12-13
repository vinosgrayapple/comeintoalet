<script setup lang="ts">
import { shallowRef, watch } from 'vue'
import { colors, type Person } from '../lib/diary'
import AppModal from './AppModal.vue'
import AppIcon from './AppIcon.vue'
const props = defineProps<{ people: Person[]; error: string }>()
const emit = defineEmits<{ close: []; save: [person: Person] }>()
const name = shallowRef(''); const color = shallowRef(colors[0]!); const editing = shallowRef<Person | null>(null)
function save() { if (!name.value.trim()) return; emit('save', { id: editing.value?.id || crypto.randomUUID(), name: name.value.trim(), color: color.value, archived: editing.value?.archived || false }) }
watch(()=>props.people,()=>{ name.value = ''; editing.value = null })
function edit(p: Person) { editing.value = p; name.value = p.name; color.value = p.color }
</script>
<template><AppModal title="Люди в дневнике" @close="emit('close')"><div class="form-body"><p class="muted">У каждого человека — своя история отметок.</p><div class="manage-people"><div v-for="p in people" :key="p.id" class="manage-person"><span class="avatar" :style="{ color: p.color, backgroundColor: p.color+'20' }">{{ p.name.slice(0,1).toUpperCase() }}</span><span class="grow">{{ p.name }}<small v-if="p.archived" class="block muted">В архиве</small></span><button class="icon-button" :aria-label="`Изменить имя: ${p.name}`" @click="edit(p)"><AppIcon name="edit" :size="17" /></button><button class="text-button" @click="emit('save',{ ...p, archived: !p.archived })">{{ p.archived ? 'Вернуть' : 'В архив' }}</button></div></div><form class="profile-form" @submit.prevent="save"><h3>{{ editing ? 'Изменить профиль' : 'Добавить человека' }}</h3><label class="field">Имя<input v-model="name" maxlength="40" placeholder="Как зовут человека?" required></label><fieldset><legend>Цвет профиля</legend><div class="flex gap-3"><button v-for="c in colors" :key="c" class="color-option" type="button" :style="{ backgroundColor: c }" :aria-label="`Цвет ${c}`" :aria-pressed="color === c" @click="color = c"><AppIcon v-if="color === c" name="check" :size="18" /></button></div></fieldset><p v-if="error" role="alert" class="error-message">{{ error }}</p><div class="flex gap-3"><button class="primary-button" type="submit">{{ editing ? 'Сохранить профиль' : 'Добавить человека' }}</button><button v-if="editing" type="button" class="text-button" @click="editing = null; name = ''">Отмена</button></div></form><p class="small muted">При архивации история сохраняется. Профиль можно вернуть в любой момент.</p></div></AppModal></template>
