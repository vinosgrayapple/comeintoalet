<script setup lang="ts">
import { reactive, shallowRef, computed } from 'vue'
import { kinds, localInput, type Entry, type EntryKind, type Person } from '../lib/diary'
import AppModal from './AppModal.vue'
import AppIcon from './AppIcon.vue'
const props = defineProps<{ people: Person[]; entry?: Entry; personId: string; date: string; error: string }>()
const emit = defineEmits<{ close: []; save: [entry: Entry]; remove: [id: string] }>()
const available = computed(()=>props.people.filter(p=>!p.archived || p.id === props.entry?.personId))
const form = reactive({ personId: props.entry?.personId || props.personId || available.value[0]?.id || '', kind: props.entry?.kind || 'urine' as EntryKind, at: props.entry ? localInput(new Date(props.entry.at)) : `${props.date}T${localInput().slice(11)}`, note: props.entry?.note || '', bristol: props.entry?.bristol || null as number | null, discomfort: props.entry?.discomfort || false })
const validation = shallowRef('')
const deleting = shallowRef(false)
function submit() {
  if (!form.personId || !available.value.some(p=>p.id === form.personId)) { validation.value = 'Выберите человека для отметки.'; return }
  const date = new Date(form.at)
  if (!form.at || !Number.isFinite(date.getTime()) || date > new Date()) { validation.value = 'Укажите дату и время, которые уже наступили.'; return }
  validation.value = ''
  emit('save', { id: props.entry?.id || crypto.randomUUID(), personId: form.personId, kind: form.kind, at: date.toISOString(), note: form.note.trim(), bristol: form.kind === 'urine' ? null : form.bristol, discomfort: form.discomfort })
}
</script>
<template><AppModal :title="entry ? 'Редактировать отметку' : 'Новая отметка'" @close="emit('close')"><form class="form-body" @submit.prevent="submit"><label class="field">Для кого<select v-model="form.personId" required><option disabled value="">Выберите человека</option><option v-for="p in available" :key="p.id" :value="p.id">{{ p.name }}</option></select></label><fieldset><legend>Тип посещения</legend><div class="kind-options"><button v-for="k in kinds" :key="k.value" type="button" :class="{ chosen: form.kind === k.value }" :aria-pressed="form.kind === k.value" @click="form.kind = k.value"><AppIcon :name="k.value === 'urine' ? 'drop' : k.value === 'stool' ? 'stool' : 'pulse'" />{{ k.short }}</button></div></fieldset><label class="field">Дата и время<input v-model="form.at" type="datetime-local" :max="localInput()" required></label><label v-if="form.kind !== 'urine'" class="field">Консистенция стула <span class="optional">необязательно</span><select v-model="form.bristol"><option :value="null">Не указывать</option><option v-for="(label,i) in ['Отдельные твёрдые комочки','Комковатый, колбасовидный','Колбасовидный с трещинами','Гладкий и мягкий','Мягкие кусочки','Рыхлые, кашицеобразные кусочки','Жидкий']" :key="i" :value="i+1">Тип {{ i+1 }} — {{ label }}</option></select></label><label class="checkbox-field"><input v-model="form.discomfort" type="checkbox">Был дискомфорт</label><label class="field">Заметка <span class="optional">необязательно</span><textarea v-model="form.note" maxlength="1000" rows="3" placeholder="Что хочется запомнить…" /></label><p v-if="validation || error" role="alert" class="error-message">{{ validation || error }}</p><div class="form-actions"><button v-if="entry && !deleting" type="button" class="danger-link" @click="deleting = true">Удалить</button><template v-if="deleting"><span>Удалить отметку?</span><button type="button" class="danger-link" @click="emit('remove',entry!.id)">Да, удалить</button><button type="button" class="text-button" @click="deleting = false">Отмена</button></template><button v-else class="primary-button ml-auto" type="submit"><AppIcon name="check" :size="18" />Сохранить отметку</button></div></form></AppModal></template>
