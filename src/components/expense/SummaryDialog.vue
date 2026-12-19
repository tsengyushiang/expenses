<script setup>
import { onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatNTD } from '@/utils/format'
import PieBreakdown from './PieBreakdown.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { track } from '@/services/analytics'

// A "統計圖表" button that opens the total and the pie charts of `summary` in a popup.
defineProps({ summary: { type: Object, required: true }, disabled: Boolean })
const { t } = useI18n()
const open = ref(false)

const onKey = (e) => e.key === 'Escape' && (open.value = false)
// While the popup is open the page behind it must not scroll, and Esc closes it.
watch(open, (isOpen) => {
  if (isOpen) track('summary_open')
  document.body.style.overflow = isOpen ? 'hidden' : ''
  if (isOpen) window.addEventListener('keydown', onKey)
  else window.removeEventListener('keydown', onKey)
})
onUnmounted(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <BaseButton type="button" :disabled="disabled" @click="open = true">{{ t('summary.open') }}</BaseButton>

  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-30 flex items-end justify-center bg-black/40 sm:items-center sm:p-6"
      @click.self="open = false"
    >
      <section
        role="dialog"
        aria-modal="true"
        :aria-label="t('summary.title')"
        class="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
      >
        <header class="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <h2 class="font-semibold">{{ t('summary.title') }}</h2>
          <button
            type="button"
            class="h-9 w-9 cursor-pointer rounded-md text-slate-500 hover:bg-slate-100"
            :aria-label="t('action.close')"
            @click="open = false"
          >
            ✕
          </button>
        </header>

        <div class="overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p class="text-sm text-slate-500">{{ t('message.total') }}</p>
          <p class="text-4xl font-semibold leading-tight text-slate-900">{{ formatNTD(summary.total) }}</p>
          <p class="mt-1 text-sm text-slate-500">{{ t('summary.records', { n: summary.count }) }}</p>

          <div v-for="g in summary.groups" :key="g.id" class="mt-6">
            <h3 class="mb-3 text-sm font-medium text-slate-500">{{ g.label }}</h3>
            <PieBreakdown :group="g" />
          </div>
        </div>
      </section>
    </div>
  </Teleport>
</template>
