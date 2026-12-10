<!--
@component
Moves to the previous enabled step. Disabled at the first one.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperPreviousState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"

  let props: PartProps<"button", StepperPreviousState> = $props()

  const part = usePart(stepper, "previous")
</script>

<Part tag="button" {part} {props} />
