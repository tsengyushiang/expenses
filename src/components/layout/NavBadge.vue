<script setup>
import { useSplitPending } from '@/composables/useSplitPending'

// How many records are waiting on the 待分帳 tab, written as "(3)" after its name.
// Only mounted while signed in, so the listener has a user.
defineProps({ name: { type: String, required: true } })
const { count } = useSplitPending()
</script>

<template>
  <span v-if="name === 'split' && count">({{ count }})</span>
</template>
