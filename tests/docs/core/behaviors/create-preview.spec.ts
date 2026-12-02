import { expect, type Locator, type Page } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

// The newest line in an example's console.
const lastLog = (example: Locator) =>
  example
    .locator("xpath=ancestor::figure[1]")
    .locator('section[aria-label="Console"] li:not([aria-hidden])')
    .last()

const example = (page: Page, name: string) =>
  page.locator(`[data-example="behaviors/${name}"]`)

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-preview")
  await expect(page.locator("[data-example]")).toHaveCount(6)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("preview: pressing and sliding previews each font, and letting go keeps one", async ({
  page,
}) => {
  await openBehaviors(page, "create-preview")
  const group = page.getByRole("radiogroup", { name: "Font" })
  const serif = group.getByRole("radio", { name: "Serif" })
  const mono = group.getByRole("radio", { name: "Mono" })
  await serif.scrollIntoViewIfNeeded()
  const a = (await serif.boundingBox())!
  const b = (await mono.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  const font = () =>
    example(page, "preview")
      .locator('[data-slot="preview-sample"]')
      .evaluate((el) =>
        (el as HTMLElement).style.getPropertyValue("--preview-font")
      )
  await page.mouse.down()
  await expect.poll(font).toContain("serif")
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 })
  await expect.poll(font).toContain("--mono")
  await page.mouse.up()
  await expect(lastLog(example(page, "preview"))).toHaveText("Chose Mono")
  await expect(mono).toHaveAttribute("aria-checked", "true")
})

test("preview themes: hovering previews, Contrast previews as nothing, and arrows are read out", async ({
  page,
}) => {
  await openBehaviors(page, "create-preview")
  const group = page.getByRole("radiogroup", { name: "Theme" })
  const paper = () =>
    example(page, "preview-themes")
      .locator('[data-slot="preview-sample"]')
      .evaluate((el) =>
        (el as HTMLElement).style.getPropertyValue("--preview-paper")
      )
  await group.getByRole("radio", { name: "Dark" }).hover()
  await expect.poll(paper).toBe("#171717")
  await page.mouse.move(0, 0)
  await expect.poll(paper).toBe("#ffffff")
  await group.getByRole("radio", { name: /Contrast/ }).hover()
  await expect.poll(paper).toBe("#ffffff")
  await group.getByRole("radio", { name: "Sepia" }).click()
  await page.mouse.move(0, 0)
  await expect.poll(paper).toBe("#f4ecd8")
  await expect(group.getByRole("radio", { name: "Sepia" })).toHaveAttribute(
    "aria-checked",
    "true"
  )
  await page.keyboard.press("ArrowUp")
  await expect.poll(paper).toBe("#171717")
  await expect(page.locator("[data-ui-sdk-announcer='']")).toHaveText(
    "Trying the Dark theme. Enter keeps it, Escape puts it back."
  )
  await page.keyboard.press("Escape")
  await expect.poll(paper).toBe("#f4ecd8")
})

test("preview tabs: dragging a tab moves it into the nearest place, Escape cancels, and Alt with an arrow moves it", async ({
  page,
}) => {
  await openBehaviors(page, "create-preview")
  const tablist = page.getByRole("tablist", { name: "Mailboxes" })
  const names = () => tablist.getByRole("tab").allTextContents()
  await tablist.scrollIntoViewIfNeeded()
  const inbox = (await tablist
    .getByRole("tab", { name: "Inbox" })
    .boundingBox())!
  const sent = (await tablist.getByRole("tab", { name: "Sent" }).boundingBox())!
  const y = inbox.y + inbox.height / 2
  await page.mouse.move(inbox.x + 10, y)
  await page.mouse.down()
  await page.mouse.move(sent.x + sent.width / 2, y, { steps: 12 })
  await page.keyboard.press("Escape")
  await page.mouse.up()
  expect(await names()).toEqual(["Inbox", "Drafts", "Sent", "Spam"])
  await page.mouse.move(inbox.x + 10, y)
  await page.mouse.down()
  await page.mouse.move(sent.x + sent.width / 2, y, { steps: 12 })
  await page.mouse.up()
  expect(await names()).toEqual(["Drafts", "Sent", "Inbox", "Spam"])
  const spam = tablist.getByRole("tab", { name: "Spam" })
  await spam.click()
  await page.keyboard.press("Alt+Home")
  expect(await names()).toEqual(["Spam", "Drafts", "Sent", "Inbox"])
  await expect(spam).toBeFocused()
  await page.keyboard.press("Alt+ArrowRight")
  expect(await names()).toEqual(["Drafts", "Spam", "Sent", "Inbox"])
  await page.keyboard.press("ArrowRight")
  await expect(tablist.getByRole("tab", { name: "Sent" })).toHaveAttribute(
    "aria-selected",
    "true"
  )
})
