import { expect, type Page } from "@playwright/test"

// Opens a docs page, fails the test on any page error, and waits for every
// live example on it to render.
async function openExamples(page: Page, url: string) {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text())
    }
  })
  await page.goto(url)
  const examples = page.locator("[data-example]")
  await expect(examples.first()).toBeVisible()
  for (const example of await examples.all()) {
    await expect(example.locator("*").first()).toBeVisible()
  }
  return { errors }
}

// Opens a Behaviors page.
const openBehaviors = (page: Page, name: string) =>
  openExamples(page, `/docs/core/behaviors/${name}`)

// Checks that every link to a place on the page, outside the examples, lands
// on an element.
async function expectLinksLand(page: Page) {
  const ids = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links
        .filter((link) => !link.closest("[data-example]"))
        .map((link) => decodeURIComponent(link.getAttribute("href")!.slice(1)))
    )
  for (const id of new Set(ids.filter(Boolean))) {
    await expect(page.locator(`[id="${id}"]`), `#${id}`).toHaveCount(1)
  }
}

export { expectLinksLand, openBehaviors, openExamples }
