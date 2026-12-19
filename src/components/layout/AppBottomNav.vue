<script setup>
import { useI18n } from 'vue-i18n'
import { NAV_ITEMS } from '@/constants/navigation'
import NavBadge from './NavBadge.vue'

const { t } = useI18n()
</script>

<template>
  <nav
    :style="{ gridTemplateColumns: `repeat(${NAV_ITEMS.length}, 1fr)` }"
    class="fixed inset-x-0 bottom-0 z-10 grid border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
  >
    <router-link
      v-for="item in NAV_ITEMS"
      :key="item.to"
      :to="item.to"
      class="flex flex-col items-center gap-0.5 py-2 text-xs text-slate-500"
      :active-class="item.exact ? '' : '!font-semibold !text-blue-600'"
      :exact-active-class="item.exact ? '!font-semibold !text-blue-600' : ''"
    >
      <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path :d="item.icon" />
      </svg>
      <span>{{ t(item.label) }}<NavBadge v-if="item.badge" :name="item.badge" /></span>
    </router-link>
  </nav>
</template>
