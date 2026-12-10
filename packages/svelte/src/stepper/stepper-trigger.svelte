<!--
@component
The button that makes its step current. Arrow keys move between steps, and
the current one says so with `aria-current="step"`.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperTriggerState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"
  import { useItem } from "./context"

  let props: PartProps<"button", StepperTriggerState> = $props()

  const item = useItem()
  const part = usePart(stepper, "trigger", () => ({ value: item.value() }))
</script>

<Part tag="button" {part} {props} />
