<script setup>
import { reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { CATEGORIES, DEFAULT_CATEGORY } from '@/constants/categories'
import { todayISO } from '@/utils/format'
import BaseField from '@/components/ui/BaseField.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = defineProps({
  initial: { type: Object, default: null },
  saving: Boolean,
  cancellable: Boolean,
})
const emit = defineEmits(['submit', 'cancel'])
const { t } = useI18n()

const blank = () => ({ amount: '', category: DEFAULT_CATEGORY, date: todayISO(), note: '' })
const form = reactive({ ...blank(), ...props.initial })

function reset() {
  Object.assign(form, blank())
}
defineExpose({ reset })
watch(() => props.initial, (v) => v && Object.assign(form, v))
</script>

<template>
  <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="emit('submit', { ...form })">
    <BaseField :label="t('field.amount')">
      <input v-model="form.amount" type="number" inputmode="numeric" min="0" step="1" required />
    </BaseField>
    <BaseField :label="t('field.category')">
      <select v-model="form.category">
        <option v-for="c in CATEGORIES" :key="c" :value="c">{{ t('category.' + c) }}</option>
      </select>
    </BaseField>
    <BaseField :label="t('field.date')">
      <input v-model="form.date" type="date" required />
    </BaseField>
    <BaseField class="sm:col-span-2" :label="t('field.note')">
      <textarea v-model="form.note" rows="2" />
    </BaseField>
    <div class="flex flex-wrap items-center gap-2 sm:col-span-2">
      <BaseButton class="w-full sm:w-auto" variant="primary" :disabled="saving">{{ t('action.save') }}</BaseButton>
      <BaseButton v-if="cancellable" type="button" @click="emit('cancel')">{{ t('action.cancel') }}</BaseButton>
      <slot name="status" />
    </div>
  </form>
</template>
