<script setup>
import { useI18n } from 'vue-i18n'
import { setLocale } from '@/i18n'
import { useAuth } from '@/composables/useAuth'
import { NAV_ITEMS } from '@/constants/navigation'
import BaseButton from '@/components/ui/BaseButton.vue'

const { t, locale } = useI18n()
const { user, logout } = useAuth()
</script>

<template>
  <header class="sticky top-0 z-10 border-b border-slate-200 bg-white">
    <div class="mx-auto flex max-w-3xl items-center gap-4 px-4 py-3 sm:px-6">
      <strong>{{ t('appName') }}</strong>
      <!-- Desktop / tablet nav; mobile uses AppBottomNav -->
      <nav v-if="user" class="hidden gap-4 text-sm sm:flex">
        <router-link
          v-for="item in NAV_ITEMS"
          :key="item.to"
          :to="item.to"
          class="text-slate-500 hover:text-slate-800"
          :active-class="item.exact ? '' : '!font-semibold !text-blue-600'"
          :exact-active-class="item.exact ? '!font-semibold !text-blue-600' : ''"
        >
          {{ t(item.label) }}
        </router-link>
      </nav>
      <span class="flex-1" />
      <router-link
        v-if="user"
        :to="{ name: 'layout' }"
        :title="t('layout.edit')"
        :aria-label="t('layout.edit')"
        class="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"
        active-class="!bg-blue-50 !text-blue-600"
      >
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="8" cy="12" r="2" />
          <circle cx="18" cy="18" r="2" />
        </svg>
      </router-link>
      <BaseButton variant="link" @click="setLocale(locale === 'zh' ? 'en' : 'zh')">
        {{ locale === 'zh' ? 'EN' : '中文' }}
      </BaseButton>
      <BaseButton v-if="user" variant="link" @click="logout">{{ t('auth.logout') }}</BaseButton>
    </div>
  </header>
</template>
