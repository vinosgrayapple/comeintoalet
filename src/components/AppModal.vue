<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import AppIcon from './AppIcon.vue'
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
onMounted(()=>dialog.value?.showModal())
</script>
<template><dialog ref="dialog" class="modal" @cancel.prevent="emit('close')" @click="($event.target === dialog) && emit('close')"><div class="modal-header"><h2>{{ title }}</h2><button class="icon-button" aria-label="Закрыть" @click="emit('close')"><AppIcon name="close" /></button></div><slot /></dialog></template>
