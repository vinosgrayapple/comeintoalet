<script setup lang="ts">
withDefaults(defineProps<{ name: string; size?: number }>(), { size: 20 })
const paths: Record<string,string> = {
  cloud: 'M7 18a5 5 0 1 1-1-9 6 6 0 0 1 11-2 5 5 0 0 1 1 11H7Z',
  globe: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
  down: 'm6 9 6 6 6-6',
  pulse: 'M2 12h5l3-8 4 16 3-8h5', plus: 'M12 5v14M5 12h14', calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z',
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M17 4a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  drop: 'M12 3C9 7 5 10 5 14a7 7 0 0 0 14 0c0-4-4-7-7-11Z', stool: 'M8 8c-3 0-4 4-1 5-4 0-5 6 0 6h10c5 0 4-6 0-6 3-1 2-5-1-5 1-3-2-5-4-5 0 3-1 5-4 5Z',
  left: 'm14 6-6 6 6 6', right: 'm10 6 6 6-6 6', close: 'm6 6 12 12M6 18 18 6', edit: 'm16 3 5 5-12 12-6 1 1-6ZM14 5l5 5',
  check: 'm5 12 4 4L19 6', shield: 'm12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6ZM8 12l3 3 5-6', download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', clock: 'M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z', archive: 'M3 3h18v4H3ZM5 7v14h14V7M10 11h4', chart: 'M4 3v18h17M8 16v-4M13 16V7M18 16v-6', leaf: 'M20 3C8 2 2 8 6 15s14 4 14-12ZM4 21l11-11',
}
</script>
<template><svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name] || paths.pulse" /></svg></template>
