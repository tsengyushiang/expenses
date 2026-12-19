<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { OTHER_COLOR } from '@/constants/chartColors'
import { formatNTD } from '@/utils/format'
import { buildSlices, sliceColors, wedgePath } from '@/utils/pie'

const props = defineProps({ group: { type: Object, required: true } })
const { t } = useI18n()

const active = ref(null)
const data = computed(() => buildSlices(props.group.rows, t('summary.other')))

const colors = computed(() => sliceColors(data.value.slices))
const color = (slice) => (slice.other ? OTHER_COLOR : colors.value.get(slice.value))
const percent = (slice) => Math.round(slice.share * 100)
const tip = (slice) =>
  `${slice.label}: ${formatNTD(slice.amount)} · ${percent(slice)}% · ${t('summary.records', { n: slice.count })}`
const dim = (slice) => (active.value !== null && active.value !== slice.value ? 0.4 : 1)
</script>

<template>
  <div class="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-8">
    <svg
      v-if="data.slices.length"
      viewBox="0 0 100 100"
      class="h-40 w-40 shrink-0"
      role="group"
      :aria-label="group.label"
    >
      <circle
        v-if="data.slices.length === 1"
        cx="50"
        cy="50"
        r="48"
        :fill="color(data.slices[0])"
      >
        <title>{{ tip(data.slices[0]) }}</title>
      </circle>
      <template v-else>
        <path
          v-for="s in data.slices"
          :key="s.value"
          :d="wedgePath(s.start, s.end)"
          :fill="color(s)"
          :opacity="dim(s)"
          stroke="#fff"
          stroke-width="1.25"
          stroke-linejoin="round"
          class="outline-none transition-opacity"
          tabindex="0"
          :aria-label="tip(s)"
          @mouseenter="active = s.value"
          @mouseleave="active = null"
          @focus="active = s.value"
          @blur="active = null"
        >
          <title>{{ tip(s) }}</title>
        </path>
      </template>
    </svg>

    <div class="w-full min-w-0 flex-1">
      <ul class="grid gap-2 text-sm">
        <li
          v-for="s in data.slices"
          :key="s.value"
          class="flex items-center gap-2 transition-opacity"
          :style="{ opacity: dim(s) }"
          :title="tip(s)"
          @mouseenter="active = s.value"
          @mouseleave="active = null"
        >
          <span class="h-3 w-3 shrink-0 rounded-sm" :style="{ background: color(s) }" aria-hidden="true" />
          <span class="min-w-0 flex-1 truncate text-slate-700">{{ s.label }}</span>
          <span class="tabular-nums text-slate-400">{{ percent(s) }}%</span>
          <span class="min-w-[5.5rem] text-right tabular-nums text-slate-900">{{ formatNTD(s.amount) }}</span>
        </li>
        <li v-for="r in data.excluded" :key="r.value" class="flex items-center gap-2" :title="`${r.label}: ${formatNTD(r.amount)}`">
          <span class="h-3 w-3 shrink-0 rounded-sm border border-slate-300" aria-hidden="true" />
          <span class="min-w-0 flex-1 truncate text-slate-700">{{ r.label }}</span>
          <span class="min-w-[5.5rem] text-right tabular-nums text-slate-900">{{ formatNTD(r.amount) }}</span>
        </li>
      </ul>
      <p v-if="data.excluded.length" class="mt-2 text-xs text-slate-400">{{ t('summary.notInPie') }}</p>
    </div>
  </div>
</template>
