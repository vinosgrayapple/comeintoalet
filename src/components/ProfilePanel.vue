<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import type { Person } from '../lib/diary'
import AppIcon from './AppIcon.vue'
import { appVersion } from '../pwa'
import { useAccount } from '../composables/useAccount'
const { t } = useI18n()
const baseUrl = import.meta.env.BASE_URL
const { user: account } = useAccount()
const props = defineProps<{ people: Person[]; selected: string }>()
defineEmits<{ select: [id: string]; manage: [] }>()
const visible = computed(()=>props.people.filter(p=>!p.archived || p.id === props.selected))
</script>
<template><aside class="sidebar"><a class="brand" href="./"><img class="brand-mark" :src="`${baseUrl}brand-mark.svg`" alt="" width="44" height="44"><span class="brand-copy"><span class="brand-name">{{ t('brandTitle') }}</span><span class="brand-caption">{{ t('familyDiary') }}</span></span></a><div class="sidebar-section"><span class="section-label">{{ t('yourDiary') }}</span><button class="nav-item active"><AppIcon name="calendar" />{{ t('visits') }}</button></div><div class="sidebar-section"><div class="flex items-center justify-between"><span class="section-label">{{ t('profiles') }}</span><button class="icon-button" :aria-label="t('manageProfiles')" @click="$emit('manage')"><AppIcon name="plus" :size="17" /></button></div><button class="profile-row" :class="{ selected: !selected }" @click="$emit('select','')"><span class="avatar all"><AppIcon name="people" :size="18" /></span>{{ t('everyone') }}<span v-if="!selected" class="selected-dot" /></button><button v-for="person in visible" :key="person.id" class="profile-row" :class="{ selected: selected === person.id }" @click="$emit('select',person.id)"><span class="avatar" :style="{ backgroundColor: person.color+'20', color: person.color }">{{ person.name.slice(0,1).toUpperCase() }}</span><span class="truncate">{{ person.name }}{{ person.archived ? t('archivedSuffix') : '' }}</span><span v-if="selected === person.id" class="selected-dot" /></button><button class="text-button add-person" @click="$emit('manage')"><AppIcon name="plus" :size="16" />{{ t('addPerson') }}</button></div><div class="sidebar-bottom"><AppIcon name="shield" :size="22" /><strong>{{ t('privacyTitle') }}</strong><p>{{ account ? t('accountPrivacy') : t('privacyNote') }}</p><span class="version-label">{{ t('version',{version:appVersion}) }}</span></div></aside></template>
