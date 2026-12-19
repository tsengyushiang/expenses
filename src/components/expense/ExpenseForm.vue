<script setup>
import { reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { defaultValue, fieldValue } from '@/utils/fields'
import FieldInput from './FieldInput.vue'
import BaseButton from '@/components/ui/BaseButton.vue'

const props = defineProps({
  fields: { type: Array, required: true },
  record: { type: Object, default: null }, // existing expense when editing
  saving: Boolean,
  cancellable: Boolean,
})
const emit = defineEmits(['submit', 'cancel'])
const { t } = useI18n()

const values = reactive({})
// 待分帳 is only flagged here; the split amounts are added on the record or in the 待分帳 list.
const split = reactive({ pending: false })
const loadSplit = () => {
  split.pending = !!props.record?.splitPending
}

// Fill in any field we don't have an answer for yet, keeping what the user already typed.
function sync() {
  for (const f of props.fields) {
    if (!(f.id in values)) values[f.id] = props.record ? fieldValue(props.record, f.id) : defaultValue(f)
  }
}

function reset() {
  for (const k of Object.keys(values)) delete values[k]
  sync()
  loadSplit()
}

loadSplit()
watch(() => props.fields, sync, { immediate: true })
watch(() => props.record, reset)
defineExpose({ reset })

// Only submit answers for fields that exist in the current layout.
const submit = () =>
  emit('submit', Object.fromEntries(props.fields.map((f) => [f.id, values[f.id]])), split.pending)
</script>

<template>
  <form class="grid grid-cols-1 gap-4 sm:grid-cols-2" @submit.prevent="submit">
    <FieldInput v-for="f in fields" :key="f.id" v-model="values[f.id]" :field="f" />
    <label class="flex items-center gap-2 sm:col-span-2">
      <input v-model="split.pending" type="checkbox" class="h-4 w-4" />
      {{ t('split.label') }}
    </label>
    <div class="flex flex-wrap items-center gap-2 sm:col-span-2">
      <BaseButton class="w-full sm:w-auto" variant="primary" :disabled="saving">{{ t('action.save') }}</BaseButton>
      <BaseButton v-if="cancellable" type="button" @click="emit('cancel')">{{ t('action.cancel') }}</BaseButton>
      <slot name="status" />
    </div>
  </form>
</template>
