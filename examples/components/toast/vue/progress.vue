<script setup lang="ts">
import {
  Toast,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/vue/toast"
import { onUnmounted } from "vue"

const toast = createToaster()
onUnmounted(() => {
  toast.dismiss()
})
</script>

<template>
  <button @click="toast('Changes saved')">Save Changes</button>
  <ToastRegion :toaster="toast">
    <Toast>
      <ToastTitle />
      <ToastProgress />
    </Toast>
  </ToastRegion>
</template>
