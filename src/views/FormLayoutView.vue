<script setup>
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuth } from '@/composables/useAuth'
import { useAction } from '@/composables/useAction'
import { useFormLayout } from '@/composables/useFormLayout'
import { resetLayout, saveLayout } from '@/services/layoutService'
import { track } from '@/services/analytics'
import FormLayoutEditor from '@/components/expense/FormLayoutEditor.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const { t } = useI18n()
const router = useRouter()
const { uid } = useAuth()
const { fields, loaded, error: loadError } = useFormLayout()

const save = useAction(async (f) => {
  await saveLayout(uid.value, f)
  track('layout_save', { field_count: f.length })
})
const reset = useAction(() => resetLayout(uid.value))

async function onReset() {
  if (!confirm(t('layout.confirmReset'))) return
  // Back to the form: the editor's draft is built once, so leaving avoids showing stale fields.
  if (await reset.run()) {
    track('layout_reset')
    router.push({ name: 'add' })
  }
}
</script>

<template>
  <router-link :to="{ name: 'add' }" class="text-sm text-blue-600 hover:underline">
    ← {{ t('action.back') }}
  </router-link>

  <div class="mt-3 rounded-xl bg-white p-4 shadow-sm">
    <StatusMessage :status="loadError ? 'error' : null" :error="loadError" />
    <p v-if="!loaded && !loadError" class="text-slate-400">…</p>
    <FormLayoutEditor
      v-else-if="loaded"
      :fields="fields"
      :saving="save.pending.value || reset.pending.value"
      :status="save.status.value ?? reset.status.value"
      :error="save.error.value || reset.error.value"
      @save="save.run"
      @reset="onReset"
      @cancel="router.push({ name: 'add' })"
    />
  </div>
</template>
