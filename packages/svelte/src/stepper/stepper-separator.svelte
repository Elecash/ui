<!--
@component
The line between its step and the next one. Hidden from assistive
technology.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperSeparatorState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"
  import { useItem } from "./context"

  let props: PartProps<"div", StepperSeparatorState> = $props()

  const item = useItem()
  const part = usePart(stepper, "separator", () => ({ value: item.value() }))
</script>

<Part tag="div" {part} {props} />
