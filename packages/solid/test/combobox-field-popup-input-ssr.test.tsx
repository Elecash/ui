import { renderToString } from "@solidjs/web"
import { expect, test } from "vitest"
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "../src/combobox"
import { Field, FieldDescription, FieldLabel } from "../src/field"

test("a search input in the popup keeps its own name in a Field's server HTML", () => {
  const html = renderToString(() => (
    <Field>
      <FieldLabel>Project</FieldLabel>
      <Combobox defaultOpen>
        <ComboboxTrigger aria-label="Project: Studio library">
          Studio library
        </ComboboxTrigger>
        <ComboboxContent>
          <ComboboxInput aria-label="Search projects" />
          <ComboboxList>
            <ComboboxItem value="studio">Studio library</ComboboxItem>
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>Where the file goes.</FieldDescription>
    </Field>
  ))
  const input = html.match(/<input[^>]*role="combobox"[^>]*>/)?.[0] ?? ""
  expect(input).toContain('aria-label="Search projects"')
  expect(input).not.toContain("aria-labelledby")
  expect(input).not.toMatch(/aria-describedby="[^"]*-description/)
})
