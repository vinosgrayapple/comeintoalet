<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import AppIcon from './AppIcon.vue'

const { t, locale } = useI18n()
const open = shallowRef(false)
const root = useTemplateRef<HTMLElement>('root')
const trigger = useTemplateRef<HTMLButtonElement>('trigger')
const menu = useTemplateRef<HTMLElement>('menu')
const menuId = `languages-${crypto.randomUUID()}`
const languages = [{ value: 'uk', label: 'Українська', symbol: 'УК' }, { value: 'en', label: 'English', symbol: 'EN' }]

async function show() {
  open.value = true
  await nextTick()
  if (open.value) menu.value?.querySelector<HTMLElement>('[aria-checked=true]')?.focus()
}
function close(restoreFocus = false) {
  open.value = false
  if (restoreFocus) trigger.value?.focus()
}
function choose(value: string) { locale.value = value; close(true) }
function outside(event: PointerEvent) {
  if (event.target instanceof Node && !root.value?.contains(event.target)) close()
}
function focusout(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node) || !root.value?.contains(event.relatedTarget)) close()
}
function navigate(event: KeyboardEvent) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const items = Array.from(menu.value?.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]') || [])
  const current = items.indexOf(document.activeElement as HTMLButtonElement)
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
  items[next]?.focus()
}
onMounted(() => document.addEventListener('pointerdown', outside))
onUnmounted(() => document.removeEventListener('pointerdown', outside))
</script>

<template>
  <div ref="root" class="language-menu" @focusout="focusout" @keydown.esc.stop.prevent="close(true)">
    <button ref="trigger" class="language-trigger" type="button" :aria-label="t('language')" :title="t('language')" aria-haspopup="menu" :aria-expanded="open" :aria-controls="menuId" @click="open ? close(true) : show()" @keydown.down.prevent="show()" @keydown.up.prevent="show()">
      <AppIcon name="globe" :size="20" /><AppIcon name="down" :size="12" />
    </button>
    <div v-if="open" :id="menuId" ref="menu" class="language-dropdown" role="menu" :aria-label="t('language')" @keydown="navigate">
      <button v-for="language in languages" :key="language.value" type="button" role="menuitemradio" :aria-checked="locale === language.value" tabindex="-1" @click="choose(language.value)">
        <span class="language-symbol" aria-hidden="true">{{ language.symbol }}</span><span>{{ language.label }}</span><AppIcon v-if="locale === language.value" name="check" :size="16" class="language-check" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.language-menu { position:relative; flex-shrink:0; }
.language-trigger { display:flex; align-items:center; justify-content:center; gap:5px; width:48px; height:40px; color:#a1a1aa; background:#18181b; border:1px solid #27272a; border-radius:9px; }
.language-trigger:hover,.language-trigger[aria-expanded=true] { color:#34d399; background:#102820; border-color:#245443; }
.language-dropdown { position:absolute; top:calc(100% + 8px); right:0; width:196px; z-index:50; padding:6px; border:1px solid #3f3f46; border-radius:12px; background:#18181b; box-shadow:0 12px 32px #00000070; }
.language-dropdown button { display:flex; align-items:center; gap:10px; width:100%; min-height:46px; padding:9px 10px; border-radius:7px; color:#d4d4d8; font-size:12px; text-align:left; }
.language-dropdown button:hover,.language-dropdown button:focus-visible { background:#27272a; }
.language-dropdown button[aria-checked=true] { background:#102820; color:#6ee7b7; }
.language-symbol { display:grid; place-items:center; width:29px; height:26px; border:1px solid #3f3f46; border-radius:6px; color:#a1a1aa; font-size:10px; font-weight:650; }
[aria-checked=true] .language-symbol { border-color:#245443; color:#34d399; }
.language-check { margin-left:auto; }
</style>
