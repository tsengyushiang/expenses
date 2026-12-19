<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAllExpenses } from '@/composables/useAllExpenses'
import { useFormLayout } from '@/composables/useFormLayout'
import { formatNTD, todayISO } from '@/utils/format'
import { buildSearchIndex, inRange, runSearch } from '@/utils/search'
import { compareExpenses } from '@/utils/sort'
import { summarizeMonth } from '@/utils/summary'
import ExpenseListItem from '@/components/expense/ExpenseListItem.vue'
import SummaryDialog from '@/components/expense/SummaryDialog.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const PAGE = 50
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { items, loading, error } = useAllExpenses()
const { fields, loaded: layoutLoaded } = useFormLayout()

// The search lives in the URL (?q=...), so going into a record and back keeps it.
const text = ref(typeof route.query.q === 'string' ? route.query.q : '')
const term = ref(text.value.trim())
const today = todayISO()
// The range only looks back from today, so a later date (e.g. typed into the URL) is ignored.
const asDate = (v) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && v <= today ? v : '')
const start = ref(asDate(route.query.start))
const end = ref(asDate(route.query.end))
const visible = ref(PAGE)

let timer
watch(text, (v) => {
  clearTimeout(timer)
  timer = setTimeout(() => (term.value = v.trim()), 200)
})
watch([term, start, end], ([q, s, e]) => {
  visible.value = PAGE
  router.replace({ query: { ...(q ? { q } : {}), ...(s ? { start: s } : {}), ...(e ? { end: e } : {}) } })
})
onUnmounted(() => clearTimeout(timer))

// Built once the history and layout are in, and only when there is something to search for.
const index = computed(() => buildSearchIndex(items.value, fields.value, t))
// Text and/or a date range. Newest first (date, then time of day), not best-match first.
const filtering = computed(() => !!(term.value || start.value || end.value))
const results = computed(() => {
  if (!filtering.value || !layoutLoaded.value || !items.value.length) return []
  const found = term.value ? runSearch(index.value, term.value) : items.value
  return found.filter((r) => inRange(r, start.value, end.value)).sort(compareExpenses)
})
watch([start, end], () => {
  if (start.value > today) start.value = today
  if (end.value > today) end.value = today
})
const rangeBackwards = computed(() => !!(start.value && end.value && start.value > end.value))
const clearRange = () => {
  start.value = ''
  end.value = ''
}
const sum = computed(() => results.value.reduce((s, r) => s + r.amount, 0))
// Charts cover every match, not only the ones loaded so far on the page.
const summary = computed(() => summarizeMonth(results.value, fields.value, t))
const shown = computed(() => results.value.slice(0, visible.value))
const linkQuery = computed(() => ({
  from: 'search',
  ...(term.value ? { q: term.value } : {}),
  ...(start.value ? { start: start.value } : {}),
  ...(end.value ? { end: end.value } : {}),
}))
</script>

<template>
  <input
    v-model="text"
    type="search"
    enterkeyhint="search"
    autocomplete="off"
    :placeholder="t('search.placeholder')"
    :aria-label="t('nav.search')"
    class="w-full"
  />

  <div class="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
    <label class="flex items-center gap-2">
      {{ t('search.start') }}
      <input v-model="start" type="date" :max="end || today" />
    </label>
    <span aria-hidden="true">–</span>
    <label class="flex items-center gap-2">
      {{ t('search.end') }}
      <input v-model="end" type="date" :min="start || undefined" :max="today" />
    </label>
    <BaseButton v-if="start || end" type="button" variant="link" @click="clearRange">{{ t('search.clearRange') }}</BaseButton>
  </div>

  <StatusMessage class="mt-3 block" :status="error ? 'error' : null" :error="error" />
  <p v-if="loading" class="mt-4 text-center text-sm text-slate-400">{{ t('search.loading') }}</p>

  <template v-else-if="!error">
    <p v-if="!filtering" class="mt-4 text-center text-sm text-slate-400">
      {{ t('search.hint') }}<br />{{ t('search.available', { n: items.length }) }}
    </p>
    <p v-else-if="rangeBackwards" class="mt-4 text-center text-sm text-red-600">{{ t('search.rangeBackwards') }}</p>
    <p v-else-if="!results.length" class="mt-4 text-center text-sm text-slate-400">{{ t('search.none') }}</p>
    <template v-else>
      <div class="mt-3 flex items-center justify-between gap-3">
        <p class="min-w-0 text-sm text-slate-500">
          {{ t('search.found', { n: results.length }) }} · {{ t('message.total') }}
          <span class="tabular-nums">{{ formatNTD(sum) }}</span>
        </p>
        <SummaryDialog :summary="summary" />
      </div>
      <div class="mt-3 grid gap-2">
        <ExpenseListItem v-for="e in shown" :key="e.id" :expense="e" :fields="fields" :show-dot="false" :link-query="linkQuery" />
      </div>
      <div v-if="results.length > shown.length" class="mt-3 flex justify-center">
        <BaseButton @click="visible += PAGE">{{ t('search.more', { n: results.length - shown.length }) }}</BaseButton>
      </div>
    </template>
  </template>
</template>
