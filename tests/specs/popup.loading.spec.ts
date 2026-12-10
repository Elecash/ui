import type { Page } from "@playwright/test"
import { expect, test } from "../fixtures"

// The code that shows a popup loads with `import()` once a popup is on the
// page. ?lazy leaves that to the popups instead of the playground, which
// loads it first for specs.

const code = {
  shown: /popup-shown/,
  placing: /\/position(\.ts|-[\w-]{8}\.js)/,
  freeze: /\/modal(\.ts|-[\w-]{8}\.js)/,
}

// Every request for one of those from now on.
function requestsFor(page: Page, pattern: RegExp) {
  const urls: string[] = []
  page.on("request", (request) => {
    if (pattern.test(request.url())) {
      urls.push(request.url())
    }
  })
  return urls
}

// Holds the code that shows a popup until the returned function is called.
async function holdShownCode(page: Page) {
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route(code.shown, async (route) => {
    await held
    await route.continue()
  })
  return release
}

const trigger = (page: Page) => page.getByRole("button", { name: "Profile" })
const popover = (page: Page) =>
  page.getByRole("dialog", { name: "Edit profile" })
const field = (page: Page) =>
  page.getByRole("textbox", { name: "Display name" })

test.describe("code that loads ahead of the first open", () => {
  test("a popover loads what shows and places it once it's on the page, and never the page freeze", async ({
    page,
    open,
  }) => {
    const shown = requestsFor(page, code.shown)
    const placing = requestsFor(page, code.placing)
    const freeze = requestsFor(page, code.freeze)
    await open("popover", { lazy: "" })
    await expect.poll(() => shown.length).toBeGreaterThan(0)
    await expect.poll(() => placing.length).toBeGreaterThan(0)
    await trigger(page).click()
    await expect(field(page)).toBeFocused()
    expect(freeze).toEqual([])
  })

  test("a modal dialog loads the page freeze too", async ({ page, open }) => {
    const freeze = requestsFor(page, code.freeze)
    await open("dialog", { lazy: "" })
    await expect.poll(() => freeze.length).toBeGreaterThan(0)
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("a tooltip never loads the page freeze", async ({ page, open }) => {
    const freeze = requestsFor(page, code.freeze)
    await open("tooltip", { lazy: "" })
    await page.getByRole("button", { name: "Before" }).focus()
    await page.keyboard.press("Tab")
    await expect(page.getByText("Save your changes")).toBeVisible()
    expect(freeze).toEqual([])
  })
})

test.describe("a popup opened before its code arrived", () => {
  test("stays hidden, then shows with focus inside, and Escape closes it", async ({
    page,
    open,
  }) => {
    const release = await holdShownCode(page)
    await open("popover", { lazy: "" })
    await trigger(page).click()
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "true")
    await expect(popover(page)).toBeHidden()

    release()
    await expect(field(page)).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(popover(page)).toBeHidden()
    await expect(trigger(page)).toBeFocused()
  })

  test("closes again without ever showing", async ({ page, open }) => {
    const release = await holdShownCode(page)
    await open("popover", { lazy: "" })
    await trigger(page).click()
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "true")
    await trigger(page).click()
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "false")

    release()
    await trigger(page).click()
    await expect(field(page)).toBeFocused()
  })

  test("a dialog's backdrop stays hidden with it", async ({ page, open }) => {
    const release = await holdShownCode(page)
    await open("dialog", { lazy: "" })
    const dialogTrigger = page.getByRole("button", { name: "Edit profile" })
    const backdrop = page.locator("[data-slot=dialog-backdrop]")
    await dialogTrigger.click()
    await expect(dialogTrigger).toHaveAttribute("data-open")
    await expect(backdrop).toBeHidden()

    release()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(backdrop).toBeVisible()
  })

  test("a field that focuses as the content mounts doesn't scroll the page, and has focus once it shows", async ({
    page,
    open,
  }) => {
    const release = await holdShownCode(page)
    await open("popover", { lazy: "", autofocus: "" })
    await page.evaluate(() => {
      const fixture = document.querySelector(".fixture")!
      const spacer = () => {
        const div = document.createElement("div")
        div.style.height = "3000px"
        return div
      }
      fixture.before(spacer())
      fixture.after(spacer())
    })
    await trigger(page).evaluate((el) => el.scrollIntoView({ block: "end" }))
    const before = await page.evaluate(() => window.scrollY)
    await trigger(page).click()
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "true")
    expect(await page.evaluate(() => window.scrollY)).toBe(before)

    release()
    await expect(field(page)).toBeFocused()
    expect(await page.evaluate(() => window.scrollY)).toBe(before)
  })

  test("closes when its code fails to load", async ({ page, open }) => {
    await page.route(code.shown, (route) => route.abort())
    await open("popover", { lazy: "" })
    await trigger(page).click()
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "false")
    await expect(popover(page)).toBeHidden()
  })

  test("open from the start, is placed once its code arrives", async ({
    page,
    open,
  }) => {
    const release = await holdShownCode(page)
    await open("popover", { lazy: "", open: "" })
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "true")
    await expect(
      page.locator("[data-slot=popover-content][data-side]")
    ).toHaveCount(0)

    release()
    await expect(popover(page)).toBeVisible()
    await expect(popover(page)).toHaveAttribute("data-side")
  })
})
