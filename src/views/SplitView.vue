<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useFormLayout } from '@/composables/useFormLayout'
import { useSplitPending } from '@/composables/useSplitPending'
import { useSplits } from '@/composables/useSplits'
import { formatNTD } from '@/utils/format'
import ExpenseListItem from '@/components/expense/ExpenseListItem.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

// Just the list of records waiting to be split. The amounts are added inside each record.
const { t } = useI18n()
const { fields } = useFormLayout()
const { items, loading, error } = useSplitPending()
const { sums } = useSplits()
const deducted = computed(() => items.value.reduce((s, r) => s + (sums.value.get(r.id) || 0), 0))
</script>

<template>
  <StatusMessage class="block" :status="error ? 'error' : null" :error="error" />
  <p v-if="loading" class="text-center text-sm text-slate-400">…</p>
  <p v-else-if="!items.length && !error" class="mt-4 text-center text-sm text-slate-400">{{ t('split.empty') }}</p>
  <template v-else-if="items.length">
    <p class="text-sm text-slate-500">{{ t('split.summary', { n: items.length, amount: formatNTD(deducted) }) }}</p>
    <div class="mt-3 grid gap-2">
      <ExpenseListItem v-for="e in items" :key="e.id" :expense="e" :fields="fields" :show-dot="false" :link-query="{ from: 'split' }" />
    </div>
  </template>
</template>
