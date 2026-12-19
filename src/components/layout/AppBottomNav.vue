<script setup>
import { useI18n } from 'vue-i18n'
import { NAV_ITEMS } from '@/constants/navigation'

const { t } = useI18n()
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
  >
    <router-link
      v-for="item in NAV_ITEMS"
      :key="item.to"
      :to="item.to"
      class="flex flex-col items-center gap-0.5 py-2 text-xs text-slate-500"
      :active-class="item.exact ? '' : '!font-semibold !text-blue-600'"
      :exact-active-class="item.exact ? '!font-semibold !text-blue-600' : ''"
    >
      <span class="text-lg leading-none">{{ item.icon }}</span>
      {{ t(item.label) }}
    </router-link>
  </nav>
</template>
