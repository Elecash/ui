import { expect } from "@playwright/test"
import { test } from "../../docs-test"
import { expectLinksLand, openBehaviors } from "./helpers"

test("every example renders without errors", async ({ page }) => {
  const { errors } = await openBehaviors(page, "keep-focus")
  await expect(page.locator("[data-example]")).toHaveCount(4)
  expect(errors).toEqual([])
  await expectLinksLand(page)
})

test("keep focus: a task that moves to the other list keeps focus, and loses it without", async ({
  page,
}) => {
  await openBehaviors(page, "keep-focus")
  const todo = page.getByRole("list", { name: "To do" })
  const done = page.getByRole("list", { name: "Done" })
  await todo.getByRole("button", { name: "Add examples" }).focus()
  await page.keyboard.press("Enter")
  await expect(done.getByRole("button", { name: "Add examples" })).toBeFocused()
  await page.keyboard.press("Space")
  await expect(todo.getByRole("button", { name: "Add examples" })).toBeFocused()
  await page.getByRole("checkbox", { name: "Keep focus on the task" }).uncheck()
  await todo.getByRole("button", { name: "Fix the links" }).focus()
  await page.keyboard.press("Enter")
  await expect(
    done.getByRole("button", { name: "Fix the links" })
  ).toBeVisible()
  await expect(
    done.getByRole("button", { name: "Fix the links" })
  ).not.toBeFocused()
})
