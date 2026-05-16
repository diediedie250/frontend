<template>
  <a-avatar :src="displaySrc || undefined" :size="size" @error="handleError">
    {{ displayName }}
  </a-avatar>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  src: {
    type: String,
    default: '',
  },
  name: {
    type: String,
    default: '',
  },
  size: {
    type: [String, Number],
    default: 40,
  },
})

const displaySrc = ref(props.src || '')

watch(
  () => props.src,
  (next) => {
    displaySrc.value = next || ''
  },
)

const displayName = computed(() => {
  const name = (props.name || '').trim()
  return name ? name.slice(0, 1) : '师'
})

function handleError() {
  displaySrc.value = ''
  return false
}
</script>
