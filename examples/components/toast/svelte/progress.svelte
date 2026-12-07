<script lang="ts">
  import { onDestroy } from "svelte"
  import {
    Toast,
    ToastProgress,
    ToastRegion,
    ToastTitle,
    createToaster,
  } from "@ui-sdk/svelte/toast"

  const toast = createToaster()
  onDestroy(() => {
    toast.dismiss()
  })
</script>

<button onclick={() => toast("Changes saved")}>Save Changes</button>
<ToastRegion toaster={toast}>
  <Toast>
    <ToastTitle />
    <ToastProgress />
  </Toast>
</ToastRegion>
