<!--
@component
One step. Its `value` names it, and `completed` marks a later step as done.
@experimental
-->
<script lang="ts">
  import {
    stepper as stepperPrimitive,
    type StepperItemProps,
    type StepperItemState,
  } from "@ui-sdk/core/stepper"
  import { setContext } from "svelte"
  import Part from "../part.svelte"
  import { useHandle } from "../instance"
  import { useHandlePart, type PartProps } from "../use-primitive.svelte"
  import { ItemKey, type ItemContext } from "./context"

  let {
    value,
    disabled,
    completed,
    ...rest
  }: PartProps<"li", StepperItemState> & StepperItemProps = $props()

  const stepper = useHandle(stepperPrimitive)
  setContext<ItemContext>(ItemKey, { value: () => value })
  const item = useHandlePart(stepper, "item", () => ({
    value,
    disabled,
    completed,
  }))
</script>

<Part tag="li" part={item} props={rest} />
