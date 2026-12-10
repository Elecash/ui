<!--
@component
What the step is. It names its trigger.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperTitleState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"
  import { useItem } from "./context"

  let props: PartProps<"div", StepperTitleState> = $props()

  const item = useItem()
  const part = usePart(stepper, "title", () => ({ value: item.value() }))
</script>

<Part tag="div" {part} {props} />
