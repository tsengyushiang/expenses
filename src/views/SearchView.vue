<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAllExpenses } from '@/composables/useAllExpenses'
import { useFormLayout } from '@/composables/useFormLayout'
import { formatNTD } from '@/utils/format'
import { buildSearchIndex, runSearch } from '@/utils/search'
import ExpenseListItem from '@/components/expense/ExpenseListItem.vue'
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
const visible = ref(PAGE)

let timer
watch(text, (v) => {
  clearTimeout(timer)
  timer = setTimeout(() => (term.value = v.trim()), 200)
})
watch(term, (q) => {
  visible.value = PAGE
  router.replace({ query: q ? { q } : {} })
})
onUnmounted(() => clearTimeout(timer))

// Built once the history and layout are in, and only when there is something to search for.
const index = computed(() => buildSearchIndex(items.value, fields.value, t))
const results = computed(() => (term.value && layoutLoaded.value && items.value.length ? runSearch(index.value, term.value) : []))
const sum = computed(() => results.value.reduce((s, r) => s + r.amount, 0))
const shown = computed(() => results.value.slice(0, visible.value))
const linkQuery = computed(() => ({ from: 'search', ...(term.value ? { q: term.value } : {}) }))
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

  <StatusMessage class="mt-3 block" :status="error ? 'error' : null" :error="error" />
  <p v-if="loading" class="mt-4 text-center text-sm text-slate-400">{{ t('search.loading') }}</p>

  <template v-else-if="!error">
    <p v-if="!term" class="mt-4 text-center text-sm text-slate-400">
      {{ t('search.hint') }}<br />{{ t('search.available', { n: items.length }) }}
    </p>
    <p v-else-if="!results.length" class="mt-4 text-center text-sm text-slate-400">{{ t('search.none') }}</p>
    <template v-else>
      <p class="mt-3 text-sm text-slate-500">
        {{ t('search.found', { n: results.length }) }} · {{ t('message.total') }}
        <span class="tabular-nums">{{ formatNTD(sum) }}</span>
      </p>
      <div class="mt-3 grid gap-2">
        <ExpenseListItem v-for="e in shown" :key="e.id" :expense="e" :fields="fields" :show-dot="false" :link-query="linkQuery" />
      </div>
      <div v-if="results.length > shown.length" class="mt-3 flex justify-center">
        <BaseButton @click="visible += PAGE">{{ t('search.more', { n: results.length - shown.length }) }}</BaseButton>
      </div>
    </template>
  </template>
</template>
