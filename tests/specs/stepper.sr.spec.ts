import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"

// What a screen reader announces, recorded by a virtual screen reader that
// follows focus and the accessibility tree. Every implementation must say the same.

type Virtual = {
  start: (options: { container: Element }) => Promise<void>
  stop: () => Promise<void>
  spokenPhraseLog: () => Promise<string[]>
}

async function record(page: Page, steps: () => Promise<void>) {
  await page.waitForFunction(() => "virtual" in window)
  await page.evaluate(() =>
    (window as unknown as { virtual: Virtual }).virtual.start({
      container: document.body,
    })
  )
  await steps()
  const log = await page.evaluate(() =>
    (window as unknown as { virtual: Virtual }).virtual.spokenPhraseLog()
  )
  await page.evaluate(() =>
    (window as unknown as { virtual: Virtual }).virtual.stop()
  )
  return log
}

const step = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })

// Tabs into the steps, walks them, then to Next and presses it.
test("announcements while moving through the steps with a keyboard", async ({
  page,
  open,
  tab,
}) => {
  await open("stepper", { sr: "" })
  const log = await record(page, async () => {
    await page.getByRole("button", { name: "Before" }).focus()
    await tab()
    await expect(step(page, "Address")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(step(page, "Shipping")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(step(page, "Payment")).toBeFocused()
    await tab()
    await expect(step(page, "Back")).toBeFocused()
    await tab()
    await expect(step(page, "Next")).toBeFocused()
    await page.keyboard.press("Enter")
    await tab({ shift: true })
    await tab({ shift: true })
    await expect(step(page, "Shipping")).toBeFocused()
  })
  // The fixture's status region announces each change.
  expect(log.filter((phrase) => !phrase.startsWith("polite:"))).toEqual([
    "document",
    "button, Before",
    "button, Address, Where it ships, current step",
    "button, Shipping, How fast it comes",
    "button, Payment, How you pay, disabled",
    "button, Back, disabled",
    "button, Next",
    "button, Back",
    "button, Shipping, How fast it comes, current step",
  ])
})
