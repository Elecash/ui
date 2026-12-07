<!--
@component
An arrow on the popup's edge that points at the input.
@stable
-->
<script lang="ts">
  import { combobox, type ComboboxArrowState } from "@ui-sdk/core/combobox"
  import { comboboxArrow } from "@ui-sdk/core/renderer"
  import Part from "../part.svelte"
  import { useHandle } from "../instance"
  import { useHandlePart, type PartProps } from "../use-primitive.svelte"

  let props: PartProps<"div", ComboboxArrowState> = $props()

  const owner = useHandle(combobox)
  owner.instance.use(comboboxArrow)
  const arrow = useHandlePart(owner, "arrow")
</script>

{#if arrow.present}
  <Part tag="div" part={arrow} {props} />
{/if}
