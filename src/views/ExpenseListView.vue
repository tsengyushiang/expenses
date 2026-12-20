<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useFormLayout } from '@/composables/useFormLayout'
import { useMonthlyExpenses } from '@/composables/useMonthlyExpenses'
import { useAllExpenses } from '@/composables/useAllExpenses'
import { currentMonth, isMonth, shiftMonth } from '@/utils/month'
import { fieldValue } from '@/utils/fields'
import { buildSlices, sliceColors } from '@/utils/pie'
import { summarizeMonth } from '@/utils/summary'
import { buildSearchIndex, inRange, runSearch } from '@/utils/search'
import { compareExpenses } from '@/utils/sort'
import { netAmount } from '@/utils/amount'
import { useSplits } from '@/composables/useSplits'
import { track } from '@/services/analytics'
import ExpenseListItem from '@/components/expense/ExpenseListItem.vue'
import { formatNTD, todayISO } from '@/utils/format'
import SummaryDialog from '@/components/expense/SummaryDialog.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const PAGE = 50
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { fields, loaded: layoutLoaded } = useFormLayout()
const { sums } = useSplits()

// One page, two modes. Browsing shows one month, live. Searching (after pressing 查詢) shows matches
// from the whole history. The month and the search both live in the URL (?m=2026-11, ?q=…&start=…&end=…)
// so they survive reloads and coming back from a record.
const today = todayISO()
const str = (v) => (typeof v === 'string' ? v : '')
// A date range only looks back from today, so a later date (e.g. typed into the URL) is ignored.
const asDate = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) && v <= today ? v : '')

const month = computed(() => (isMonth(route.query.m) ? route.query.m : currentMonth()))
const setMonth = (m) => isMonth(m) && router.replace({ query: { m } })
const isCurrentMonth = computed(() => month.value === currentMonth())

const applied = computed(() => ({ q: str(route.query.q).trim(), start: asDate(route.query.start), end: asDate(route.query.end) }))
const searching = computed(() => !!(applied.value.q || applied.value.start || applied.value.end))
const searchKey = computed(() => JSON.stringify(applied.value))
// The search panel replaces the month view while it is open, so only one of the two is ever on screen.
const panelOpen = ref(false)
const mode = computed(() => panelOpen.value || searching.value)

// What is typed in the form. Only pressing 查詢 (or Enter) applies it, and only then is the history read.
const text = ref(str(route.query.q))
const start = ref(applied.value.start)
const end = ref(applied.value.end)
watch([start, end], () => {
  if (start.value > today) start.value = today
  if (end.value > today) end.value = today
})
const rangeBackwards = computed(() => !!(start.value && end.value && start.value > end.value))
const draft = computed(() => ({ q: text.value.trim(), start: start.value, end: end.value }))
const canSearch = computed(() => !rangeBackwards.value && !!(draft.value.q || draft.value.start || draft.value.end))
const keepMonth = () => (isMonth(route.query.m) ? { m: route.query.m } : {})

const { items: monthItems, loading: monthLoading, error: monthError } = useMonthlyExpenses(
  computed(() => (mode.value ? null : month.value)),
)
const { items: allItems, loading: allLoading, error: allError, load: loadAll } = useAllExpenses()

// The whole history is read (or taken from the in-memory cache) only when a search is applied.
watch(searchKey, () => searching.value && loadAll(), { immediate: true })
watch(searchKey, () => (visible.value = PAGE))

function submit() {
  if (!canSearch.value) return
  const d = draft.value
  if (searching.value && JSON.stringify(d) === searchKey.value) return loadAll() // same search again: refresh
  router.replace({ query: { ...keepMonth(), ...(d.q ? { q: d.q } : {}), ...(d.start ? { start: d.start } : {}), ...(d.end ? { end: d.end } : {}) } })
}
function closeSearch() {
  panelOpen.value = false
  text.value = ''
  start.value = ''
  end.value = ''
  router.replace({ query: keepMonth() })
}

const loading = computed(() => (searching.value ? allLoading.value : monthLoading.value))
const error = computed(() => (searching.value ? allError.value : monthError.value))
const visible = ref(PAGE)

// Built once the history and layout are in. Text and/or a date range, newest first (not best-match first).
const index = computed(() => buildSearchIndex(allItems.value, fields.value, t))
const results = computed(() => {
  if (!searching.value || !layoutLoaded.value || !allItems.value.length) return []
  const { q, start: s, end: e } = applied.value
  const found = q ? runSearch(index.value, q) : allItems.value
  return found.filter((r) => inRange(r, s, e)).sort(compareExpenses)
})
const items = computed(() => (searching.value ? results.value : monthItems.value))
const shown = computed(() => (searching.value ? results.value.slice(0, visible.value) : monthItems.value))
const summary = computed(() => summarizeMonth(items.value, fields.value, t, sums.value))
const sum = computed(() => results.value.reduce((s, r) => s + netAmount(r, sums.value), 0))

// One event per finished search; says whether keywords / a date range were used and how many matched, not what was typed.
watch(
  [searchKey, allLoading],
  () => {
    const { q, start: s, end: e } = applied.value
    if (searching.value && !allLoading.value && !allError.value)
      track('search', { has_keyword: !!q, has_date_range: !!(s || e), result_count: results.value.length })
  },
  { flush: 'post' },
)

const linkQuery = computed(() => ({
  from: 'search',
  ...(applied.value.q ? { q: applied.value.q } : {}),
  ...(applied.value.start ? { start: applied.value.start } : {}),
  ...(applied.value.end ? { end: applied.value.end } : {}),
}))

// Each row carries the colour of its slice in the first pie (the first dropdown field, usually the category).
const colorField = computed(() => fields.value.find((f) => f.type === 'dropdown'))
const colors = computed(() => {
  const group = summary.value.groups.find((g) => g.id === colorField.value?.id)
  return group ? sliceColors(buildSlices(group.rows, '').slices) : new Map()
})
const dotColor = (expense) => (colorField.value ? colors.value.get(fieldValue(expense, colorField.value.id)) ?? null : null)

const navBtn =
  'flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
</script>

<template>
  <!-- Browsing: the month switcher, with a search button. Searching: the search panel in its place. -->
  <div v-if="!mode" class="flex items-center justify-center gap-2">
    <button type="button" :class="navBtn" :aria-label="t('month.prev')" @click="setMonth(shiftMonth(month, -1))">‹</button>
    <input
      type="month"
      :value="month"
      :aria-label="t('month.pick')"
      class="min-w-0 flex-1 px-1 text-center"
      @change="setMonth($event.target.value)"
    />
    <button type="button" :class="navBtn" :aria-label="t('month.next')" @click="setMonth(shiftMonth(month, 1))">›</button>
    <button
      type="button"
      class="h-10 shrink-0 cursor-pointer rounded-md border border-slate-300 bg-white px-3 text-sm text-blue-600 hover:bg-slate-50 disabled:cursor-default disabled:text-slate-300 disabled:hover:bg-white"
      :disabled="isCurrentMonth"
      @click="setMonth(currentMonth())"
    >
      {{ t('month.current') }}
    </button>
    <button type="button" :class="navBtn" :aria-label="t('nav.search')" :title="t('nav.search')" @click="panelOpen = true">
      <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z" />
      </svg>
    </button>
  </div>

  <!-- Same place and look as the back link on a record's page. -->
  <button v-else type="button" class="cursor-pointer text-sm text-blue-600 hover:underline" @click="closeSearch">
    ← {{ t('action.back') }}
  </button>
  <form v-if="mode" class="mt-3 grid gap-3 rounded-xl bg-white p-4 shadow-sm" @submit.prevent="submit">
    <label class="grid gap-1 text-xs text-slate-500">
      {{ t('search.keyword') }}
      <input
        v-model="text"
        type="search"
        enterkeyhint="search"
        autocomplete="off"
        autofocus
        :placeholder="t('search.placeholder')"
        class="w-full !text-base"
      />
    </label>
    <!-- minmax(0, …) and min-w-0: a date input has a wide intrinsic size on phones, and without them it pushes past the card. -->
    <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
      <label class="grid min-w-0 gap-1 text-xs text-slate-500">
        {{ t('search.start') }}
        <input v-model="start" type="date" :max="end || today" class="w-full min-w-0 !px-2 !text-sm" />
      </label>
      <label class="grid min-w-0 gap-1 text-xs text-slate-500">
        {{ t('search.end') }}
        <input v-model="end" type="date" :min="start || undefined" :max="today" class="w-full min-w-0 !px-2 !text-sm" />
      </label>
    </div>
    <p v-if="rangeBackwards" class="text-sm text-red-600">{{ t('search.rangeBackwards') }}</p>
    <div class="flex items-center gap-2">
      <BaseButton type="submit" variant="primary" class="flex-1" :disabled="!canSearch">{{ t('search.submit') }}</BaseButton>
      <BaseButton v-if="start || end" type="button" @click="start = end = ''">{{ t('search.clearRange') }}</BaseButton>
    </div>
  </form>

  <StatusMessage class="mt-3 block" :status="error ? 'error' : null" :error="error" />

  <p v-if="mode && !searching" class="mt-4 text-center text-sm text-slate-400">{{ t('search.hint') }}</p>
  <p v-else-if="searching && loading" class="mt-4 text-center text-sm text-slate-400">{{ t('search.loading') }}</p>

  <div v-else class="mt-4 grid gap-4 transition-opacity" :class="loading ? 'opacity-60' : ''">
    <div v-if="items.length" class="flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm">
      <div class="min-w-0">
        <p class="text-sm text-slate-500">
          {{ t('message.total') }} · {{ t(searching ? 'search.found' : 'summary.records', { n: items.length }) }}
        </p>
        <p class="truncate text-3xl font-semibold leading-tight text-slate-900">{{ formatNTD(searching ? sum : summary.total) }}</p>
      </div>
      <SummaryDialog :summary="summary" />
    </div>
    <p v-else-if="searching && !error" class="text-center text-sm text-slate-400">{{ t('search.none') }}</p>
    <p v-else-if="!loading && !searching" class="text-center text-sm text-slate-400">{{ t('message.empty') }}</p>

    <div class="grid gap-2">
      <ExpenseListItem
        v-for="e in shown"
        :key="e.id"
        :expense="e"
        :fields="fields"
        :dot-color="searching ? null : dotColor(e)"
        :show-dot="!searching"
        :link-query="searching ? linkQuery : undefined"
      />
    </div>
    <div v-if="searching && results.length > shown.length" class="flex justify-center">
      <BaseButton @click="visible += PAGE">{{ t('search.more', { n: results.length - shown.length }) }}</BaseButton>
    </div>
  </div>
</template>
