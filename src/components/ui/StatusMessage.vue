<script setup>
import { useI18n } from 'vue-i18n'

defineProps({
  status: String, // 'success' | 'error' | null
  error: String,
})
const { t } = useI18n()
</script>

<template>
  <span v-if="status === 'success'" class="text-sm text-green-600">✓ {{ t('message.saved') }}</span>
  <span v-else-if="status === 'error'" class="text-sm text-red-600">
    ✗ {{ t('message.failed') }}<template v-if="error"> ({{ error }})</template>
  </span>
</template>
