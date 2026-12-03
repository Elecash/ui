<!--
@component
A polite live region for loading and result counts. Its content is yours, from its children's state.
@stable
-->
<script lang="ts">
  import { combobox, type ComboboxStatusState } from "@ui-sdk/core/combobox"
  import { comboboxStatus } from "@ui-sdk/core/renderer"
  import Part from "../part.svelte"
  import { useHandle } from "../instance"
  import { useHandlePart, type PartProps } from "../use-primitive.svelte"

  let props: PartProps<"div", ComboboxStatusState> = $props()

  const owner = useHandle(combobox)
  owner.instance.use(comboboxStatus)
  const status = useHandlePart(owner, "status")
</script>

<Part tag="div" part={status} {props} />
