<script setup lang="ts">
import { shallowRef, watch } from 'vue'
const props = defineProps<{ user: { uid: string; photoURL: string | null; displayName: string | null; email: string | null } }>()
const failed = shallowRef(false)
watch(() => [props.user.uid, props.user.photoURL], () => { failed.value = false })
</script>

<template>
  <span class="account-avatar-image" aria-hidden="true">
    <img v-if="user.photoURL && !failed" :src="user.photoURL" alt="" referrerpolicy="no-referrer" @error="failed = true">
    <template v-else>{{ (user.displayName || user.email || '?').slice(0,1).toUpperCase() }}</template>
  </span>
</template>

<style scoped>
.account-avatar-image { overflow:hidden; }
.account-avatar-image img { display:block; width:100%; height:100%; object-fit:cover; border-radius:inherit; }
</style>
