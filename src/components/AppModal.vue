<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from './AppIcon.vue'
const { t } = useI18n()
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
onMounted(()=>dialog.value?.showModal())
</script>
<template><dialog ref="dialog" class="modal" @cancel.prevent="emit('close')" @click="($event.target === dialog) && emit('close')"><div class="modal-header"><h2>{{ title }}</h2><button class="icon-button" :aria-label="t('close')" @click="emit('close')"><AppIcon name="close" /></button></div><slot /></dialog></template>
