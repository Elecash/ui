<!--
@component
The steps, as an ordered list.
@experimental
-->
<script lang="ts">
  import { stepper, type StepperListState } from "@ui-sdk/core/stepper"
  import Part from "../part.svelte"
  import { usePart } from "../instance"
  import type { PartProps } from "../use-primitive.svelte"

  let props: PartProps<"ol", StepperListState> = $props()

  const list = usePart(stepper, "list")
</script>

<Part tag="ol" part={list} {props} />
