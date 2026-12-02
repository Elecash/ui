// A toggle or checkbox reading the signal behind its group's controlled
// `value` settles in the flush the value changes, with no relay.
import { render } from "@solidjs/web"
import { createSignal, flush, OBSERVE, type JSX } from "solid-js"
import { attribution } from "solid-js/attribution"
import { afterEach, expect, test } from "vitest"
import { Checkbox, CheckboxGroup } from "../src/checkbox"
import { Toggle, ToggleGroup } from "../src/toggle"

let dispose = () => {}
let stop = () => {}
let release = () => {}
afterEach(() => {
  dispose()
  stop()
  release()
  document.body.replaceChildren()
})

const groups: Record<
  string,
  {
    view: (value: () => string[], set: (next: string[]) => void) => JSX.Element
    shown: string
  }
> = {
  ToggleGroup: {
    view: (value, set) => (
      <ToggleGroup aria-label="Feedback" value={value()} onValueChange={set}>
        <Toggle value="good" data-chosen={value().join()}>
          Good
        </Toggle>
        <Toggle value="bad" data-chosen={value().join()}>
          Bad
        </Toggle>
      </ToggleGroup>
    ),
    shown: '[aria-pressed="true"]',
  },
  CheckboxGroup: {
    view: (value, set) => (
      <CheckboxGroup
        aria-label="Feedback"
        value={value()}
        onValueChange={set}
        allValues={["good", "bad"]}
      >
        <Checkbox parent aria-label="All" data-chosen={value().join()} />
        <Checkbox value="good" aria-label="Good" data-chosen={value().join()} />
        <Checkbox value="bad" aria-label="Bad" data-chosen={value().join()} />
      </CheckboxGroup>
    ),
    shown: '[aria-checked="true"], [aria-checked="mixed"]',
  },
}

for (const [name, { view, shown }] of Object.entries(groups)) {
  test(`a controlled ${name} whose members read its value settles without a relay`, async () => {
    const codes: string[] = []
    stop = OBSERVE!.diagnostics.subscribe((event) => codes.push(event.code))
    release = attribution.enable({
      log: false,
      hotTime: false,
      wastedRecompute: false,
    })
    const [value, setValue] = createSignal<string[]>([])
    const root = document.body.appendChild(document.createElement("div"))
    dispose = render(() => view(value, setValue), root)
    flush()
    ;(
      root.querySelector<HTMLElement>('[aria-label="Good"]') ??
      root.querySelector("button")!
    ).click()
    flush()
    await new Promise((done) => setTimeout(done))
    flush()
    expect(
      [...root.querySelectorAll(shown)].map(
        (el) => el.getAttribute("aria-label") ?? el.textContent
      )
    ).toEqual(name === "ToggleGroup" ? ["Good"] : ["All", "Good"])
    expect(codes).toEqual([])
  })
}
