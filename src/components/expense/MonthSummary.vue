<script setup>
import { useI18n } from 'vue-i18n'
import { formatNTD } from '@/utils/format'

defineProps({ summary: { type: Object, required: true } })
const { t } = useI18n()

// Bar length is relative to the largest row in the same breakdown. Nonzero rows keep a sliver.
const barWidth = (row, rows) => {
  const max = Math.max(...rows.map((r) => Math.abs(r.amount)))
  return max ? Math.max((Math.abs(row.amount) / max) * 100, 1.5) : 0
}

// Tooltip carries the figures the row doesn't print: share of the group, and record count.
const tip = (row, group) => {
  const positives = group.rows.reduce((s, r) => (r.amount > 0 ? s + r.amount : s), 0)
  const share = row.amount > 0 && positives ? ` · ${Math.round((row.amount / positives) * 100)}%` : ''
  return `${row.label}: ${formatNTD(row.amount)}${share} · ${t('summary.records', { n: row.count })}`
}
</script>

<template>
  <section class="rounded-xl bg-white p-4 shadow-sm sm:p-6">
    <p class="text-sm text-slate-500">{{ t('message.total') }}</p>
    <p class="text-5xl font-semibold leading-tight text-slate-900">{{ formatNTD(summary.total) }}</p>
    <p class="mt-1 text-sm text-slate-500">{{ t('summary.records', { n: summary.count }) }}</p>

    <div v-for="g in summary.groups" :key="g.id" class="mt-6">
      <h2 class="mb-3 text-sm font-medium text-slate-500">{{ g.label }}</h2>
      <ul class="grid gap-3">
        <li v-for="r in g.rows" :key="r.value" :title="tip(r, g)">
          <div class="flex items-baseline justify-between gap-3 text-sm">
            <span class="min-w-0 truncate text-slate-700">{{ r.label }}</span>
            <span class="tabular-nums text-slate-900">{{ formatNTD(r.amount) }}</span>
          </div>
          <div class="mt-1 border-l border-slate-300" aria-hidden="true">
            <div
              class="h-2 rounded-r"
              :class="r.amount < 0 ? 'bg-slate-400' : 'bg-[#257de0]'"
              :style="{ width: barWidth(r, g.rows) + '%' }"
            />
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
