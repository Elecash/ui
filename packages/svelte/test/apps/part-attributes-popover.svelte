<script lang="ts">
  import { popover, type PopoverController } from "@ui-sdk/core/popover"
  import { Popover, PopoverContent } from "../../src/popover"
  import { providePartAttributes } from "../../src/primitive"

  let { controller }: { controller: PopoverController } = $props()

  providePartAttributes(popover, (slot, attributes) => ({
    ...attributes,
    class: [`theme-${slot}`, attributes.class],
  }))
</script>

<Popover {controller}><PopoverContent>Share</PopoverContent></Popover>
