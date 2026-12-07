import { expect, test } from "../fixtures"
import { styledContentFixture as f } from "../fixtures/styled-content"

// A data root renders its own list unless the app renders the content. The
// app's content may sit inside a component of its own, which the root can't
// see among its children, and the root still never renders a second list.

test.beforeEach(async ({ open }) => {
  await open("styled-content")
})

test("a select renders only the content inside a component of the app's own", async ({
  page,
}) => {
  await expect(
    page.getByRole("option", { name: f.items[0].label })
  ).toBeVisible()
  await expect(page.getByRole("listbox")).toHaveCount(1)
  await expect(page.locator('[data-slot="select-content"]')).toHaveCount(1)
  await expect(page.locator('[data-slot="select-content"]')).toContainClass(
    "styled"
  )
})

test("the server renders that content once, and it hydrates without mismatches", async ({
  page,
  framework,
}) => {
  test.skip(!framework.endsWith("-ssr"), "Only for server-rendered fixtures.")
  await expect(
    page.getByRole("option", { name: f.items[0].label })
  ).toBeVisible()
  const { contents, errors } = await page.evaluate(() => {
    const realm = window as unknown as {
      __serverHtml: string
      __hydrationErrors: string[]
    }
    const template = document.createElement("template")
    template.innerHTML = realm.__serverHtml
    return {
      contents: [
        ...template.content.querySelectorAll('[data-slot="select-content"]'),
      ].map((el) => el.className),
      errors: realm.__hydrationErrors,
    }
  })
  expect(contents).toEqual(["popup styled"])
  expect(errors).toEqual([])
})
