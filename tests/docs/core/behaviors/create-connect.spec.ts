import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "create-connect")
  await expect(page.locator("[data-example]")).toHaveCount(5)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("connect: a drag from an output to an input connects them, and so does the keyboard", async ({
  page,
}) => {
  await openBehaviors(page, "create-connect")
  const prompt = page.getByRole("button", { name: "Prompt" })
  await prompt.scrollIntoViewIfNeeded()
  const out = prompt.locator('[data-side="right"]')
  const input = page
    .getByRole("button", { name: "Answer" })
    .locator('[data-side="left"]')
  const from = (await out.boundingBox())!
  const to = (await input.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(to.x + to.width / 2 + 10, to.y + to.height / 2 + 6, {
    steps: 10,
  })
  await expect(input).toHaveAttribute("data-connect", "target")
  await page.mouse.up()
  const edges = page.locator('[data-slot="flow-edge"]')
  await expect(edges).toHaveCount(1)
  await expect(prompt).toHaveAttribute(
    "aria-description",
    "Connected to Answer."
  )

  await prompt.focus()
  await page.keyboard.press("c")
  await page.keyboard.press("ArrowRight")
  await expect(
    page.getByRole("button", { name: "Summary" }).locator('[data-side="left"]')
  ).toHaveAttribute("data-connect", "target")
  await page.keyboard.press("Enter")
  await expect(edges).toHaveCount(2)
  await expect(prompt).toHaveAttribute(
    "aria-description",
    "Connected to Answer, Summary."
  )
})

test("connect patch: a cable snaps from afar, a second patch unplugs, and code patches and cancels", async ({
  page,
}) => {
  await openBehaviors(page, "create-connect")
  const jack = (port: string) =>
    page
      .locator('[data-slot="bay-jack"]')
      .nth(["mic", "guitar", "synth", "ch1", "ch2", "ch3"].indexOf(port))
  const cables = page.locator('[data-slot="bay-cable"]')
  await jack("mic").scrollIntoViewIfNeeded()
  const drag = async (from: string, to: string) => {
    const a = (await jack(from).boundingBox())!
    const b = (await jack(to).boundingBox())!
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    // 40 pixels short: inside the 48 pixel radius.
    await page.mouse.move(b.x + b.width / 2 - 40, b.y + b.height / 2, {
      steps: 10,
    })
    await expect(jack(to)).toHaveAttribute("data-connect", "target")
    await page.mouse.up()
  }
  await drag("mic", "ch2")
  await expect(cables).toHaveCount(1)
  await expect(page.getByRole("button", { name: "Mic" })).toHaveAttribute(
    "aria-description",
    "Into Channel 2."
  )
  await expect(page.locator("[data-ui-sdk-announcer='assertive']")).toHaveText(
    "Mic into Channel 2."
  )
  await drag("mic", "ch2")
  await expect(cables).toHaveCount(0)
  await page
    .locator('[data-slot="bay-action"]', { hasText: "Synth into 3" })
    .click()
  await expect(cables).toHaveCount(1)
  await expect(
    page.getByRole("button", { name: "Synth", exact: true })
  ).toHaveAttribute("aria-description", "Into Channel 3.")
  // From the keyboard, then Cancel lets go.
  await page.getByRole("button", { name: "Guitar" }).focus()
  await page.keyboard.press("Enter")
  await expect(jack("guitar")).toHaveAttribute("data-connect", "source")
  await page.locator('[data-slot="bay-action"]', { hasText: "Cancel" }).click()
  await expect(jack("guitar")).not.toHaveAttribute("data-connect")
  await expect(page.locator('[data-slot="bay-draft"]')).toHaveAttribute("d", "")
})
