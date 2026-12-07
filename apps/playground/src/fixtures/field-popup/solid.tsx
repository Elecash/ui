import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@ui-sdk/solid/combobox"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/solid/field"
import { render } from "@solidjs/web"
import { For } from "solid-js"
import { fieldPopupFixture as f } from "tests/fixtures/field.ts"
import { presentationOption } from "tests/fixtures/presentation.ts"

function Fixture() {
  return (
    <div class="fixture">
      <button>Before</button>
      <Field>
        <FieldLabel>{f.project.label}</FieldLabel>
        <Combobox {...presentationOption()}>
          <ComboboxInput class="input" />
          <ComboboxTrigger aria-label={f.project.trigger}>▾</ComboboxTrigger>
          <ComboboxContent class="popup list-popup">
            <ComboboxList>
              <For each={f.project.items}>
                {(item) => (
                  <ComboboxItem class="item" value={item.value}>
                    {item.label}
                  </ComboboxItem>
                )}
              </For>
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <FieldDescription>{f.project.description}</FieldDescription>
      </Field>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { Fixture, mount }
