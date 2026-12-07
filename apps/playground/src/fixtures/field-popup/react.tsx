import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@ui-sdk/react/combobox"
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { fieldPopupFixture as f } from "tests/fixtures/field.ts"
import { presentationOption } from "tests/fixtures/presentation.ts"

function Fixture() {
  const inPopup = new URLSearchParams(location.search).has("in-popup")
  return (
    <div className="fixture">
      <button>Before</button>
      <Field>
        <FieldLabel>{f.project.label}</FieldLabel>
        <Combobox {...presentationOption()}>
          {inPopup ? (
            <ComboboxTrigger>{f.project.items[0].label}</ComboboxTrigger>
          ) : (
            <>
              <ComboboxInput className="input" />
              <ComboboxTrigger aria-label={f.project.trigger}>
                ▾
              </ComboboxTrigger>
            </>
          )}
          <ComboboxContent className="popup list-popup">
            {inPopup && <ComboboxInput aria-label={f.project.search} />}
            <ComboboxList>
              {f.project.items.map((item) => (
                <ComboboxItem
                  key={item.value}
                  className="item"
                  value={item.value}
                >
                  {item.label}
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <FieldDescription>{f.project.description}</FieldDescription>
      </Field>
    </div>
  )
}

function mount(root: HTMLElement) {
  createRoot(root).render(
    <React.StrictMode>
      <Fixture />
    </React.StrictMode>
  )
}

export { Fixture, mount }
