<!-- Checked by svelte-check, never rendered: a wrapper typed with a component's shared options can spread them into the component. -->
<script lang="ts">
  import { Combobox, type ComboboxSharedOptions } from "../../src/combobox"
  import { Listbox, type ListboxSharedOptions } from "../../src/listbox"
  import { Select, type SelectSharedOptions } from "../../src/select"

  let {
    select,
    combobox,
    listbox,
  }: {
    select: SelectSharedOptions
    combobox: ComboboxSharedOptions
    listbox: ListboxSharedOptions
  } = $props()
</script>

<Select {...select} />
<Combobox {...combobox} />
<Listbox {...listbox} />
