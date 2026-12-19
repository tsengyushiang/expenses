<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/composables/useAuth'
import { useAction } from '@/composables/useAction'
import { useSplits } from '@/composables/useSplits'
import { addSplit, deleteSplit, setSplitPending } from '@/services/expenseService'
import { formatNTD } from '@/utils/format'
import { netAmount } from '@/utils/amount'
import BaseButton from '@/components/ui/BaseButton.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

// The 待分帳 part of one record, on its page: a checkbox, the split amounts recorded against it (any
// number of them, stored in their own collection), and a 完成分帳 button.
const props = defineProps({ expense: { type: Object, required: true } })
const emit = defineEmits(['changed'])
const { t } = useI18n()
const { uid } = useAuth()
const { sums, splitsFor } = useSplits()

const entries = computed(() => splitsFor(props.expense.id))
const total = computed(() => sums.value.get(props.expense.id) || 0)
const showEntries = computed(() => props.expense.splitPending || entries.value.length > 0)

// A number input's v-model is a number once something is typed (and '' when empty), so don't treat it as text.
const text = ref('')
const isEmpty = computed(() => text.value === '' || text.value == null)
const value = computed(() => Number(text.value))
const tooMuch = computed(() => props.expense.amount > 0 && total.value + value.value > props.expense.amount)
const canAdd = computed(() => !isEmpty.value && Number.isFinite(value.value) && value.value > 0 && !tooMuch.value)

const run = (fn) => async (...a) => {
  await fn(...a)
  emit('changed')
}
const setPending = useAction(run((pending) => setSplitPending(uid.value, props.expense.id, pending)))
const add = useAction(run(() => addSplit(uid.value, props.expense.id, value.value)))
const remove = useAction(run((id) => deleteSplit(uid.value, id)))

async function onAdd() {
  if (canAdd.value && (await add.run())) text.value = ''
}

const failed = computed(() => [setPending, add, remove].find((a) => a.status.value === 'error'))
</script>

<template>
  <div class="grid grid-cols-1 gap-3">
    <label class="flex items-center gap-2">
      <input
        type="checkbox"
        class="h-4 w-4"
        :checked="!!expense.splitPending"
        :disabled="setPending.pending.value"
        @change="setPending.run($event.target.checked)"
      />
      {{ t('split.label') }}
    </label>

    <template v-if="showEntries">
      <ul v-if="entries.length" class="grid grid-cols-1 gap-1">
        <li v-for="s in entries" :key="s.id" class="flex items-center justify-between gap-2 text-sm">
          <span class="tabular-nums">{{ formatNTD(s.amount) }}</span>
          <button
            type="button"
            class="h-8 w-8 cursor-pointer rounded-md text-slate-400 hover:bg-slate-100 hover:text-red-600"
            :aria-label="t('split.remove')"
            :disabled="remove.pending.value"
            @click="remove.run(s.id)"
          >
            ✕
          </button>
        </li>
      </ul>

      <form class="flex flex-wrap items-center gap-2" @submit.prevent="onAdd">
        <input v-model="text" type="number" inputmode="numeric" min="1" step="1" :placeholder="t('split.placeholder')" class="min-w-0 flex-1" />
        <BaseButton :disabled="!canAdd || add.pending.value">{{ t('split.add') }}</BaseButton>
      </form>

      <BaseButton
        v-if="expense.splitPending"
        type="button"
        variant="primary"
        class="justify-self-start"
        :disabled="setPending.pending.value"
        @click="setPending.run(false)"
      >
        {{ t('split.done') }}
      </BaseButton>
      <p v-else class="text-sm font-medium text-emerald-600">✓ {{ t('split.finished') }}</p>

      <p v-if="tooMuch" class="text-sm text-red-600">{{ t('split.tooMuch') }}</p>
      <p v-else-if="total" class="text-sm text-slate-500">
        {{ t('split.total', { total: formatNTD(total), net: formatNTD(netAmount(expense, sums)) }) }}
      </p>
    </template>

    <StatusMessage :status="failed ? 'error' : null" :error="failed?.error.value" />
  </div>
</template>
