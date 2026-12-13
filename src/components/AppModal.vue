<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { onMounted, onBeforeUnmount, useTemplateRef } from 'vue'
import AppIcon from './AppIcon.vue'
const { t } = useI18n()
const props = withDefaults(defineProps<{ title: string; selection?: boolean; focusSelector?: string }>(), { selection: false })
const emit = defineEmits<{ close: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const titleId = `modal-${crypto.randomUUID()}`
let previousFocus: HTMLElement | null = null
onMounted(() => {
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
  dialog.value?.showModal()
  if (props.focusSelector) {
    const target = dialog.value?.querySelector<HTMLElement>(props.focusSelector)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  }
})
onBeforeUnmount(() => {
  dialog.value?.close()
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true })
})
function backdropClick(event: MouseEvent) {
  const element = dialog.value
  if (!element || event.target !== element) return
  const rect = element.getBoundingClientRect()
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) emit('close')
}
</script>
<template>
  <dialog ref="dialog" class="modal" :class="{ 'selection-modal': selection }" :aria-labelledby="titleId" @cancel.prevent="emit('close')" @click="backdropClick">
    <div class="modal-header"><h2 :id="titleId">{{ title }}</h2><button type="button" class="icon-button modal-close" :aria-label="t('close')" @click="emit('close')"><AppIcon name="close" /></button></div>
    <div class="modal-content"><slot /></div>
  </dialog>
</template>
