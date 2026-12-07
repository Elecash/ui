<script lang="ts">
  import {
    Combobox,
    ComboboxContent,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    ComboboxTrigger,
  } from "@ui-sdk/svelte/combobox"
  import { Field, FieldDescription, FieldLabel } from "@ui-sdk/svelte/field"
  import { fieldPopupFixture as f } from "tests/fixtures/field.ts"
  import { presentationOption } from "tests/fixtures/presentation.ts"

  const inPopup = new URLSearchParams(location.search).has("in-popup")
</script>

<div class="fixture">
  <button>Before</button>
  <Field>
    <FieldLabel>{f.project.label}</FieldLabel>
    <Combobox {...presentationOption()}>
      {#if inPopup}
        <ComboboxTrigger>{f.project.items[0].label}</ComboboxTrigger>
      {:else}
        <ComboboxInput class="input" />
        <ComboboxTrigger aria-label={f.project.trigger}>▾</ComboboxTrigger>
      {/if}
      <ComboboxContent class="popup list-popup">
        {#if inPopup}
          <ComboboxInput aria-label={f.project.search} />
        {/if}
        <ComboboxList>
          {#each f.project.items as item (item.value)}
            <ComboboxItem class="item" value={item.value}
              >{item.label}</ComboboxItem
            >
          {/each}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
    <FieldDescription>{f.project.description}</FieldDescription>
  </Field>
</div>
