import { expect, test } from "../fixtures"

// Only *-ssr projects render on the server first.
test.beforeEach(({ framework }) => {
  test.skip(!framework.endsWith("-ssr"), "Only for server-rendered fixtures.")
})

const hydrationErrors = (page: import("@playwright/test").Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __hydrationErrors: string[] }).__hydrationErrors
  )

const serverMarkup = (page: import("@playwright/test").Page) =>
  page.evaluate(() => {
    const markup = (window as unknown as { __serverMarkup: string })
      .__serverMarkup
    const doc = new DOMParser().parseFromString(markup, "text/html")
    const status = (value: string) =>
      [...doc.querySelectorAll('[data-slot="stepper-item"]')].map((item) =>
        item.hasAttribute(`data-${value}`)
      )
    return {
      stops: doc.querySelectorAll('[data-slot="stepper-trigger"][tabindex="0"]')
        .length,
      current: doc
        .querySelector('[aria-current="step"]')
        ?.getAttribute("aria-labelledby"),
      complete: status("complete"),
      upcoming: status("upcoming"),
      panels: doc.querySelectorAll('[data-slot="stepper-panel"]').length,
    }
  })

test("the stepper hydrates without mismatches and works", async ({
  page,
  open,
}) => {
  await open("stepper", { value: "payment" })
  await page.waitForLoadState("networkidle")
  await page.getByRole("button", { name: "Back" }).click()
  await expect(
    page.getByRole("button", { name: "Shipping", exact: true })
  ).toHaveAttribute("aria-current", "step")
  expect(await hydrationErrors(page)).toEqual([])
})

test("the server renders each step's status, one tab stop and the current panel", async ({
  page,
  open,
}) => {
  await open("stepper", { value: "payment" })
  const server = await serverMarkup(page)
  expect(server.stops).toBe(1)
  expect(server.current).toMatch(/title-payment$/)
  expect(server.complete).toEqual([true, true, false, false])
  expect(server.upcoming).toEqual([false, false, false, true])
  expect(server.panels).toBe(1)
})
