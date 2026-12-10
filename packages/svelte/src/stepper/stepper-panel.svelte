<!--
@component
The content of the step its `value` names, in the page while that step is
current.
@experimental
-->
<script lang="ts">
  import {
    stepper,
    type StepperPanelProps,
    type StepperPanelState,
  } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"

  let {
    value,
    keepMounted,
    ...rest
  }: PartProps<"div", StepperPanelState> & StepperPanelProps = $props()

  const panel = usePart(stepper, "panel", () => ({ value, keepMounted }))
</script>

{#if panel.present}
  <Part tag="div" part={panel} props={rest} />
{/if}
