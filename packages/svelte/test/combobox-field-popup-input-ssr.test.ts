import { render } from "svelte/server"
import { expect, test } from "vitest"
import App from "./apps/combobox-field-popup-input-app.svelte"

test("a search input in the popup keeps its own name in a Field's server HTML", () => {
  const { body } = render(App, { props: { inPopup: true } })
  const input = body.match(/<input[^>]*role="combobox"[^>]*>/)?.[0] ?? ""
  expect(input).toContain('aria-label="Search projects"')
  expect(input).not.toContain("aria-labelledby")
  expect(input).not.toMatch(/aria-describedby="[^"]*-description/)
})
