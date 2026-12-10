<!--
@component
Moves to the next enabled step. Disabled at the last one.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperNextState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"

  let props: PartProps<"button", StepperNextState> = $props()

  const part = usePart(stepper, "next")
</script>

<Part tag="button" {part} {props} />
