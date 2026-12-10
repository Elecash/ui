<script lang="ts">
  import { createPopoverController } from "@ui-sdk/core/popover"
  import { PopoverTrigger } from "../../src/popover"
  import ThemedPopover from "./part-attributes-popover.svelte"

  const share = createPopoverController()
</script>

<PopoverTrigger controller={share} class="mine">Share</PopoverTrigger>
<ThemedPopover controller={share} />
