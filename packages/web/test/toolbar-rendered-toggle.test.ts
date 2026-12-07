// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { defineToggleElements } from "../src/toggle"
import { defineToolbarElements } from "../src/toolbar"

const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

const tabIndexes = () =>
  ["Bold", "Italic", "Share"].map((name) =>
    document
      .querySelector(`button[aria-label="${name}"]`)!
      .getAttribute("tabindex")
  )

const arrowRight = (name: string) =>
  document
    .querySelector(`button[aria-label="${name}"]`)!
    .dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
    )

afterEach(() => {
  document.body.replaceChildren()
})

test("toolbar buttons that wrap toggles keep one tab stop, on the first", async () => {
  defineToolbarElements()
  defineToggleElements()
  document.body.innerHTML = `
    <ui-toolbar aria-label="Text style">
      <ui-toolbar-button><ui-toggle><button aria-label="Bold">B</button></ui-toggle></ui-toolbar-button>
      <ui-toolbar-button><ui-toggle><button aria-label="Italic">I</button></ui-toggle></ui-toolbar-button>
      <ui-toolbar-button><button aria-label="Share">S</button></ui-toolbar-button>
    </ui-toolbar>
  `
  await settle()
  expect(tabIndexes()).toEqual(["0", "-1", "-1"])
  arrowRight("Bold")
  await settle()
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Italic")
  expect(tabIndexes()).toEqual(["-1", "0", "-1"])
  arrowRight("Italic")
  await settle()
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Share")
  expect(tabIndexes()).toEqual(["-1", "-1", "0"])
})
