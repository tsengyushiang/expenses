<script setup>
defineProps({
  variant: { type: String, default: 'secondary' }, // primary | secondary | danger | link
})

const styles = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 border-blue-600',
  secondary: 'bg-white text-slate-700 hover:bg-slate-50 border-slate-300',
  danger: 'bg-white text-red-600 hover:bg-red-50 border-red-600',
  link: 'border-transparent bg-transparent text-blue-600 hover:underline px-1',
}
</script>

<template>
  <button
    class="cursor-pointer rounded-md border min-h-10 px-4 py-2 text-sm font-medium transition disabled:cursor-default disabled:opacity-50"
    :class="styles[variant]"
  >
    <slot />
  </button>
</template>
