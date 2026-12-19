<script setup>
defineProps({ label: String })
</script>

<template>
  <label class="grid gap-1 text-sm text-slate-500">
    {{ label }}
    <slot />
  </label>
</template>
