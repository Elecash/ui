// @vitest-environment jsdom
import { Component } from "@angular/core"
import { expect, test } from "vitest"
import { Checkbox } from "../src/checkbox"
import { Switch } from "../src/switch"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [Checkbox, Switch],
  template: `
    <form>
      <button uiCheckbox name="terms" value="yes" form="other">Terms</button>
      <button uiSwitch name="digest" value="weekly" defaultChecked>
        Digest
      </button>
    </form>
  `,
})
class Root {}

test("a static name, value and form go to the hidden input, not the button", async () => {
  const { host: container } = await mount(Root)
  for (const button of container.querySelectorAll("button")) {
    expect(button.hasAttribute("name")).toBe(false)
    expect(button.hasAttribute("value")).toBe(false)
    expect(button.hasAttribute("form")).toBe(false)
  }
  const form = container.querySelector("form")!
  expect(form.elements.namedItem("digest")).toBeInstanceOf(HTMLInputElement)
  expect((form.elements.namedItem("digest") as HTMLInputElement).value).toBe(
    "weekly"
  )
  const terms = container.querySelector<HTMLInputElement>('input[name="terms"]')
  expect(terms?.value).toBe("yes")
  expect(terms?.getAttribute("form")).toBe("other")
})
