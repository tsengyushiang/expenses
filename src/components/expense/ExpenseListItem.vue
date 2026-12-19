<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatNTD } from '@/utils/format'
import { summarize } from '@/utils/fields'

const props = defineProps({
  expense: { type: Object, required: true },
  fields: { type: Array, required: true },
  deleting: Boolean,
})
const emit = defineEmits(['delete'])
const { t } = useI18n()

const summary = computed(() => summarize(props.fields, props.expense, t))
</script>

<template>
  <div class="flex items-center gap-2 rounded-xl bg-white shadow-sm transition hover:shadow">
    <router-link
      :to="{ name: 'record-detail', params: { id: expense.id } }"
      class="flex min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3"
    >
      <span class="min-w-0">
        {{ summary.title }}
        <span v-if="summary.subtitle" class="block truncate text-xs text-slate-400">{{ summary.subtitle }}</span>
      </span>
      <span class="font-semibold tabular-nums">{{ formatNTD(expense.amount) }}</span>
    </router-link>
    <button
      type="button"
      class="mr-2 min-h-10 cursor-pointer rounded-md px-3 py-1 text-sm text-red-600 hover:bg-red-50 disabled:cursor-default disabled:opacity-50"
      :disabled="deleting"
      :aria-label="t('action.delete')"
      @click="emit('delete', expense)"
    >
      {{ t('action.delete') }}
    </button>
  </div>
</template>
