<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/composables/useAuth'
import AppHeader from '@/components/layout/AppHeader.vue'
import AppBottomNav from '@/components/layout/AppBottomNav.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const { t } = useI18n()
const version = __APP_VERSION__
const commitUrl = __APP_COMMIT__ ? `https://github.com/tsengyushiang/expenses/commit/${__APP_COMMIT__}` : ''
const { user, ready, login, authError } = useAuth()
const loginError = ref('')

async function onLogin() {
  loginError.value = ''
  try {
    await login()
  } catch (e) {
    console.error(e)
    loginError.value = e.code || e.message
  }
}
</script>

<template>
  <AppHeader />
  <main class="mx-auto w-full max-w-3xl p-4 pb-24 sm:p-6 sm:pb-6">
    <p v-if="!ready" class="text-slate-400">…</p>
    <div v-else-if="!user" class="flex flex-col items-center gap-3 py-16">
      <BaseButton variant="primary" @click="onLogin">{{ t('auth.login') }}</BaseButton>
      <p v-if="loginError || authError" class="text-sm text-red-600">{{ loginError || authError }}</p>
    </div>
    <router-view v-else />
    <p class="mt-8 text-center text-xs text-slate-400">
      {{ t('app.version') }}
      <a v-if="commitUrl" :href="commitUrl" target="_blank" rel="noopener" class="font-mono underline">{{ version }}</a>
      <span v-else class="font-mono">{{ version }}</span>
    </p>
  </main>
  <AppBottomNav v-if="user" />
</template>
