// @vitest-environment jsdom
import { Component } from "@angular/core"
import { expect, test } from "vitest"
import {
  NumberInput,
  NumberInputControl,
  NumberInputGroup,
  NumberInputScrubArea,
  NumberInputScrubAreaCursor,
} from "../src/number-input"
import { mount } from "./mount"

@Component({
  selector: "test-root",
  imports: [
    NumberInput,
    NumberInputControl,
    NumberInputGroup,
    NumberInputScrubArea,
    NumberInputScrubAreaCursor,
  ],
  template: `
    <div uiNumberInput [defaultValue]="100">
      <span uiNumberInputScrubArea id="area">
        Amount
        <span *uiNumberInputScrubAreaCursor></span>
      </span>
      <div uiNumberInputGroup>
        <input uiNumberInputControl aria-label="Amount" />
      </div>
    </div>
  `,
})
class Scrubbing {}

test("a scrub area's cursor renders in the body", async () => {
  const { host, settle } = await mount(Scrubbing)
  host.querySelector("#area")!.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      button: 0,
      pointerType: "mouse",
      isPrimary: true,
    })
  )
  await settle()
  const cursor = document.querySelector(
    '[data-slot="number-input-scrub-area-cursor"]'
  )
  expect(cursor?.parentElement).toBe(document.body)
})
