<script setup lang="ts" generic="T extends string | number | null">
import { computed, shallowRef } from 'vue'
import AppIcon from './AppIcon.vue'
import AppModal from './AppModal.vue'

const props = defineProps<{
  modelValue: T
  label: string
  options: { value: T; label: string; description?: string; icon?: string; color?: string }[]
  compact?: boolean
  placeholder?: string
}>()
const emit = defineEmits<{ 'update:modelValue': [value: T] }>()
const open = shallowRef(false)
const selected = computed(() => props.options.find(option => option.value === props.modelValue))
const valueId = `select-value-${crypto.randomUUID()}`

function choose(value: T) { emit('update:modelValue', value); open.value = false }
function navigate(event: KeyboardEvent) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const list = event.currentTarget as HTMLElement
  const items = Array.from(list.querySelectorAll<HTMLButtonElement>('[role="option"]'))
  const current = items.indexOf(document.activeElement as HTMLButtonElement)
  let next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
  items[next]?.focus({ preventScroll: true })
  items[next]?.scrollIntoView({ block: 'nearest' })
}
</script>

<template>
  <div class="app-select" :class="{ 'app-select-compact': compact }">
    <button type="button" class="select-trigger" :aria-label="label" :aria-describedby="valueId" aria-haspopup="dialog" :aria-expanded="open" @click="open = true" @keydown.down.prevent="open = true">
      <AppIcon v-if="selected?.icon" :name="selected.icon" :size="16" class="select-trigger-icon" />
      <span :id="valueId" class="select-trigger-value">{{ selected?.label || placeholder || label }}</span>
      <AppIcon name="down" :size="16" class="select-chevron" />
    </button>
    <AppModal v-if="open" :title="label" selection focus-selector="[aria-selected=true]" @close="open = false">
      <div class="select-options" role="listbox" :aria-label="label" @keydown="navigate">
        <button v-for="(option, index) in options" :key="index" type="button" role="option" class="select-option" :aria-selected="option.value === modelValue" :tabindex="option.value === modelValue ? 0 : -1" @click="choose(option.value)">
          <span v-if="option.icon" class="select-option-icon"><AppIcon :name="option.icon" :size="20" /></span>
          <span v-else-if="option.color" class="select-option-avatar" :style="{ color: option.color, backgroundColor: option.color + '25' }">{{ option.label.slice(0,1).toUpperCase() }}</span>
          <span class="select-option-copy"><strong>{{ option.label }}</strong><small v-if="option.description">{{ option.description }}</small></span>
          <span class="select-option-check"><AppIcon v-if="option.value === modelValue" name="check" :size="16" /></span>
        </button>
      </div>
    </AppModal>
  </div>
</template>

<style scoped>
.app-select { min-width:0; }
.select-trigger { display:flex; align-items:center; gap:9px; width:100%; min-height:46px; padding:11px 13px; border:1px solid #3f3f46; border-radius:9px; color:#e4e4e7; background:#101012; text-align:left; font-size:13px; font-weight:450; }
.select-trigger:hover,.select-trigger[aria-expanded=true] { border-color:#34d399; background:#151e1a; }
.select-trigger-icon { color:#a1a1aa; flex-shrink:0; }
.select-trigger-value { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.select-chevron { color:#71717a; flex-shrink:0; }
.app-select-compact .select-trigger { min-height:38px; padding:8px 10px; font-size:11px; gap:7px; background:#18181b; border-color:#27272a; }
.app-select-compact .select-trigger:hover { border-color:#52525b; }
.select-options { padding:10px; display:flex; flex-direction:column; gap:4px; }
.select-option { display:flex; align-items:center; gap:12px; min-height:55px; width:100%; padding:12px 14px; border:1px solid transparent; border-radius:10px; text-align:left; color:#d4d4d8; background:transparent; }
.select-option:hover { background:#222225; }
.select-option[aria-selected=true] { background:#102820; border-color:#245443; color:#6ee7b7; }
.select-option-copy { flex:1; min-width:0; }
.select-option-copy strong { font-weight:500; font-size:14px; display:block; line-height:1.5; overflow-wrap:anywhere; }
.select-option-copy small { display:block; color:#a1a1aa; font-size:12px; line-height:1.6; margin-top:3px; }
.select-option-check { display:grid; place-items:center; width:22px; height:22px; border-radius:50%; border:1px solid #52525b; flex-shrink:0; }
.select-option[aria-selected=true] .select-option-check { background:#34d399; border-color:#34d399; color:#052e22; }
.select-option-icon,.select-option-avatar { display:grid; place-items:center; width:34px; height:34px; flex-shrink:0; border-radius:10px; background:#27272a; color:#a1a1aa; }
.select-option[aria-selected=true] .select-option-icon { background:#164e3c; color:#34d399; }
.select-option-avatar { border-radius:50%; font-size:13px; font-weight:600; }
@media(max-width:700px) { .select-options { padding:8px 12px max(16px,env(safe-area-inset-bottom)); gap:5px; } .select-option { min-height:58px; padding:13px 12px; } .select-option-copy strong { font-size:14px; } .app-select-compact .select-trigger { font-size:11px; min-height:40px; } }
</style>
