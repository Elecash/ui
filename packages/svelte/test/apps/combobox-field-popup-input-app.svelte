<script lang="ts">
  import {
    Combobox,
    ComboboxContent,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
  } from "../../src/combobox"
  import { Field, FieldDescription, FieldLabel } from "../../src/field"

  let { inPopup = true }: { inPopup?: boolean } = $props()
</script>

<Field>
  <FieldLabel>Project</FieldLabel>
  <Combobox defaultOpen>
    <ComboboxTrigger aria-label="Project: Studio library"
      >Studio library</ComboboxTrigger
    >
    {#if !inPopup}
      <ComboboxInput aria-label="Search projects" />
    {/if}
    <ComboboxContent>
      {#if inPopup}
        <ComboboxInput aria-label="Search projects" />
      {/if}
      <ComboboxList>
        <ComboboxItem value="studio">Studio library</ComboboxItem>
      </ComboboxList>
    </ComboboxContent>
  </Combobox>
  <FieldDescription>Where the file goes.</FieldDescription>
</Field>
