<!--
@component
The number or icon that marks its step.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperIndicatorState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"
  import { useItem } from "./context"

  let props: PartProps<"span", StepperIndicatorState> = $props()

  const item = useItem()
  const part = usePart(stepper, "indicator", () => ({ value: item.value() }))
</script>

<Part tag="span" {part} {props} />
