<!--
@component
More about its step. It describes its trigger.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperDescriptionState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"
  import { useItem } from "./context"

  let props: PartProps<"div", StepperDescriptionState> = $props()

  const item = useItem()
  const part = usePart(stepper, "description", () => ({ value: item.value() }))
</script>

<Part tag="div" {part} {props} />
