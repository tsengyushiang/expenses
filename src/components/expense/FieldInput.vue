<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { resolveText } from '@/utils/fields'
import BaseField from '@/components/ui/BaseField.vue'

const props = defineProps({ field: { type: Object, required: true } })
const model = defineModel()
const { t } = useI18n()

const label = computed(() => resolveText(props.field, t) + (props.field.required ? ' *' : ''))
const isAmount = computed(() => props.field.id === 'amount')
</script>

<template>
  <BaseField :label="label" :class="field.type === 'textarea' ? 'sm:col-span-2' : ''">
    <textarea v-if="field.type === 'textarea'" v-model="model" rows="2" :required="field.required" />
    <select v-else-if="field.type === 'dropdown'" v-model="model" :required="field.required">
      <option v-if="!field.required" value="" />
      <option v-for="o in field.options" :key="o.value" :value="o.value">{{ resolveText(o, t) }}</option>
    </select>
    <input
      v-else-if="field.type === 'number'"
      v-model="model"
      type="number"
      :inputmode="isAmount ? 'numeric' : 'decimal'"
      :step="isAmount ? 1 : 'any'"
      :min="isAmount ? 0 : undefined"
      :required="field.required"
    />
    <input v-else-if="field.type === 'date'" v-model="model" type="date" :required="field.required" />
    <input v-else v-model="model" type="text" :required="field.required" />
  </BaseField>
</template>
