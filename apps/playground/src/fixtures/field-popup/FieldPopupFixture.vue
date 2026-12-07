<script setup lang="ts">
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@ui-sdk/vue/combobox"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/vue/field"
import { fieldPopupFixture as f } from "tests/fixtures/field.ts"
import { presentationOption } from "tests/fixtures/presentation.ts"

const presentation = presentationOption()
const inPopup = new URLSearchParams(location.search).has("in-popup")
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <Field>
      <FieldLabel>{{ f.project.label }}</FieldLabel>
      <Combobox v-bind="presentation">
        <ComboboxTrigger v-if="inPopup">{{
          f.project.items[0].label
        }}</ComboboxTrigger>
        <template v-else>
          <ComboboxInput class="input" />
          <ComboboxTrigger :aria-label="f.project.trigger">▾</ComboboxTrigger>
        </template>
        <ComboboxContent class="popup list-popup">
          <ComboboxInput v-if="inPopup" :aria-label="f.project.search" />
          <ComboboxList>
            <ComboboxItem
              v-for="item in f.project.items"
              :key="item.value"
              class="item"
              :value="item.value"
            >
              {{ item.label }}
            </ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>{{ f.project.description }}</FieldDescription>
    </Field>
  </div>
</template>
