<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { FIELD_TYPES, LOCKED_FIELD_IDS } from '@/constants/formLayout'
import { newId, resolveText } from '@/utils/fields'
import BaseButton from '@/components/ui/BaseButton.vue'
import StatusMessage from '@/components/ui/StatusMessage.vue'

const props = defineProps({
  fields: { type: Array, required: true },
  saving: Boolean,
  status: String,
  error: String,
})
const emit = defineEmits(['save', 'cancel', 'reset'])
const { t } = useI18n()

// `original` remembers the translated text so we can tell whether the user changed a built-in label.
// Untouched built-ins keep their translation key and stay bilingual.
const toDraftOption = (o) => {
  const label = resolveText(o, t)
  return { value: o.value, labelKey: o.labelKey, label, original: label }
}
const toDraft = (f) => {
  const label = resolveText(f, t)
  return {
    id: f.id,
    type: f.type,
    required: !!f.required || LOCKED_FIELD_IDS.includes(f.id),
    labelKey: f.labelKey,
    label,
    original: label,
    options: (f.options || []).map(toDraftOption),
  }
}

const draft = ref(props.fields.map(toDraft))
const newType = ref('text')
const invalid = ref(false)
const isLocked = (d) => LOCKED_FIELD_IDS.includes(d.id)

function move(i, dir) {
  const j = i + dir
  if (j < 0 || j >= draft.value.length) return
  const a = draft.value
  ;[a[i], a[j]] = [a[j], a[i]]
}

const addOption = (d) => d.options.push({ value: newId(), label: '', original: '' })
const removeOption = (d, i) => d.options.splice(i, 1)
const removeField = (i) => draft.value.splice(i, 1)
const onTypeChange = (d) => {
  if (d.type === 'dropdown' && !d.options.length) addOption(d)
}

function addField() {
  const d = { id: newId(), type: newType.value, required: false, label: '', original: '', options: [] }
  if (d.type === 'dropdown') addOption(d)
  draft.value.push(d)
}

const textOf = (item) =>
  item.labelKey && item.label === item.original ? { labelKey: item.labelKey } : { label: item.label.trim() }

function submit() {
  const out = []
  for (const d of draft.value) {
    const field = { id: d.id, type: d.type, required: isLocked(d) || d.required, ...textOf(d) }
    if (!field.labelKey && !field.label) return (invalid.value = true)
    if (d.type === 'dropdown') {
      field.options = d.options
        .map((o) => ({ value: o.value, ...textOf(o) }))
        .filter((o) => o.labelKey || o.label)
      if (!field.options.length) return (invalid.value = true)
    }
    out.push(field)
  }
  invalid.value = false
  emit('save', out)
}

const iconBtn =
  'h-9 w-9 shrink-0 cursor-pointer rounded-md border border-slate-300 text-slate-500 hover:bg-slate-50 disabled:cursor-default disabled:opacity-30'
</script>

<template>
  <div class="grid grid-cols-1 gap-3">
    <h2 class="font-semibold">{{ t('layout.title') }}</h2>

    <div v-for="(d, i) in draft" :key="d.id" class="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3">
      <div class="flex items-center gap-2">
        <input v-model="d.label" class="min-w-0 flex-1" :placeholder="t('layout.label')" />
        <button type="button" :class="iconBtn" :disabled="i === 0" :aria-label="t('layout.moveUp')" @click="move(i, -1)">↑</button>
        <button type="button" :class="iconBtn" :disabled="i === draft.length - 1" :aria-label="t('layout.moveDown')" @click="move(i, 1)">↓</button>
        <button v-if="!isLocked(d)" type="button" :class="[iconBtn, '!text-red-600']" :aria-label="t('layout.remove')" @click="removeField(i)">✕</button>
        <span v-else :class="iconBtn" class="invisible" />
      </div>

      <div class="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        <select v-model="d.type" :disabled="isLocked(d)" @change="onTypeChange(d)">
          <option v-for="ft in FIELD_TYPES" :key="ft" :value="ft">{{ t('layout.type.' + ft) }}</option>
        </select>
        <label class="flex items-center gap-2">
          <input v-model="d.required" type="checkbox" class="h-4 w-4" :disabled="isLocked(d)" />
          {{ t('layout.required') }}
        </label>
        <span v-if="isLocked(d)" class="text-xs text-slate-400">{{ t('layout.locked') }}</span>
      </div>

      <div v-if="d.type === 'dropdown'" class="grid grid-cols-1 gap-2 border-l-2 border-slate-200 pl-3">
        <div v-for="(o, oi) in d.options" :key="o.value" class="flex items-center gap-2">
          <input v-model="o.label" class="min-w-0 flex-1" :placeholder="t('layout.optionPlaceholder')" />
          <button type="button" :class="iconBtn" :aria-label="t('layout.remove')" @click="removeOption(d, oi)">✕</button>
        </div>
        <div><BaseButton type="button" variant="link" @click="addOption(d)">+ {{ t('layout.addOption') }}</BaseButton></div>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <select v-model="newType">
        <option v-for="ft in FIELD_TYPES" :key="ft" :value="ft">{{ t('layout.type.' + ft) }}</option>
      </select>
      <BaseButton type="button" @click="addField">+ {{ t('layout.addField') }}</BaseButton>
    </div>

    <p v-if="invalid" class="text-sm text-red-600">{{ t('layout.invalid') }}</p>

    <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
      <BaseButton type="button" variant="primary" :disabled="saving" @click="submit">{{ t('layout.save') }}</BaseButton>
      <BaseButton type="button" @click="emit('cancel')">{{ t('action.back') }}</BaseButton>
      <StatusMessage :status="status" :error="error" />
      <span class="flex-1" />
      <BaseButton type="button" variant="danger" :disabled="saving" @click="emit('reset')">{{ t('layout.reset') }}</BaseButton>
    </div>
  </div>
</template>
