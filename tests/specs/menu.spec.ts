import type { Locator } from "@playwright/test"
import {
  expect,
  focusIsWithin,
  isSheet,
  lastAction,
  menuNamed,
  opacityOf,
  pageNow,
  slowTransitions,
  test,
  transitionedIn,
  waitForStill,
} from "../fixtures"
import {
  addScroller,
  composingEscape,
  dropFocus,
  emulateAndroidBack,
  holdsFocus,
  moveIntoShadowRoot,
  openCloseWatchers,
  pressBack,
} from "../fixtures/popup"

// Behavior follows the WAI-ARIA menu button pattern:
// https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/

test.beforeEach(async ({ open }) => {
  await open("menu")
})

async function clip(menu: Locator, fromEnd: number) {
  await menu.evaluate(async (el, offset) => {
    el.style.maxHeight = "160px"
    el.style.overflowY = "auto"
    await new Promise(requestAnimationFrame)
    el.scrollTop = el.scrollHeight - el.clientHeight - offset
  }, fromEnd)
}

async function scrollUnder(menu: Locator, item: Locator, y: number) {
  const box = (await item.boundingBox())!
  await menu.evaluate(
    (el, by) => {
      el.scrollTop += by
    },
    box.y + box.height / 2 - y
  )
}

test.describe("trigger", () => {
  test("advertises its menu and reflects the open state", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "File" })
    await expect(trigger).toHaveAttribute("aria-haspopup", "menu")
    await expect(trigger).toHaveAttribute("aria-expanded", "false")

    await trigger.click()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
  })

  test("click opens the menu and moves focus into it", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    await expect(menuNamed(page, "File")).toBeVisible()
    await expect.poll(() => focusIsWithin(page, "menu")).toBe(true)
  })

  test("focus stays in the menu when its focused element leaves the page", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "File" }).click()
    await dropFocus(menuNamed(page, "File"), "remove")
    await expect.poll(() => focusIsWithin(page, "menu")).toBe(true)
    await expect(menuNamed(page, "File")).toBeVisible()
  })

  test("click on the open trigger closes the menu", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.click()
    await expect(menuNamed(page, "File")).toBeVisible()
    await trigger.click()
    await expect(menuNamed(page, "File")).toBeHidden()
  })

  for (const key of ["Enter", " ", "ArrowDown"]) {
    test(`${key === " " ? "Space" : key} opens the menu and focuses the first item`, async ({
      page,
    }) => {
      await page.getByRole("button", { name: "File" }).focus()
      await page.keyboard.press(key)
      await expect(
        page.getByRole("menuitem", { name: "New file" })
      ).toBeFocused()
    })
  }

  test("ArrowUp opens the menu and focuses the last item", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).focus()
    await page.keyboard.press("ArrowUp")
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
  })

  for (const when of ["during", "after"]) {
    test(`open written back ${when} openchange keeps focus on the last item`, async ({
      page,
      framework,
    }) => {
      test.skip(framework !== "web", "The web menu's open property")
      await page.evaluate((later) => {
        const menu = document.querySelector("ui-menu") as HTMLElement & {
          open: boolean
        }
        menu.addEventListener("openchange", (event) => {
          const write = () =>
            (menu.open = (
              event as CustomEvent<{ value: boolean }>
            ).detail.value)
          if (later) {
            queueMicrotask(write)
          } else {
            write()
          }
        })
      }, when === "after")
      await page.getByRole("button", { name: "File" }).focus()
      await page.keyboard.press("ArrowUp")
      await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
    })
  }

  test("setOpen(true) on an open menu leaves focus where it is", async ({
    page,
    framework,
  }) => {
    test.skip(framework !== "web", "The web menu's api property")
    await page.getByRole("button", { name: "File" }).focus()
    await page.keyboard.press("ArrowUp")
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
    const changed = await page.evaluate(() =>
      (
        document.querySelector("ui-menu") as HTMLElement & {
          api: { setOpen: (open: boolean) => boolean }
        }
      ).api.setOpen(true)
    )
    expect(changed).toBe(false)
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
  })

  test("a click on a trigger in a shadow root opens the menu, and it stays open", async ({
    page,
    framework,
  }) => {
    test.skip(
      framework.startsWith("react"),
      "React stops hearing events once its tree moves into a shadow root."
    )
    await moveIntoShadowRoot(page.locator(".fixture"))
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.click()
    await expect(menuNamed(page, "File")).toBeVisible()
    await page.waitForTimeout(100)
    await expect(menuNamed(page, "File")).toBeVisible()
    await expect(trigger).toHaveAttribute("aria-expanded", "true")
  })
})

test.describe("keyboard navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.getByRole("button", { name: "File" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("menuitem", { name: "New file" })).toBeFocused()
  })

  test("ArrowDown and ArrowUp move between items, skipping separators and labels", async ({
    page,
  }) => {
    await page.keyboard.press("ArrowDown")
    await expect(page.getByRole("menuitem", { name: "Open…" })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    await expect(
      page.getByRole("menuitemcheckbox", { name: "Show sidebar" })
    ).toBeFocused()
    await page.keyboard.press("ArrowUp")
    await page.keyboard.press("ArrowUp")
    await expect(page.getByRole("menuitem", { name: "Open…" })).toBeFocused()
  })

  test("ArrowDown and ArrowUp skip items the page hides", async ({ page }) => {
    await page
      .getByRole("menuitem", { name: "Open…" })
      .evaluate((el) => el.setAttribute("hidden", ""))
    await page.keyboard.press("ArrowDown")
    await expect(page.getByRole("menuitem", { name: "Save" })).toBeFocused()
    await page.keyboard.press("ArrowUp")
    await expect(page.getByRole("menuitem", { name: "New file" })).toBeFocused()
  })

  test("disabled items are focusable", async ({ page }) => {
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    const save = page.getByRole("menuitem", { name: "Save" })
    await expect(save).toBeFocused()
    await expect(save).toHaveAttribute("aria-disabled", "true")
  })

  test("focus wraps at both ends", async ({ page }) => {
    await page.keyboard.press("ArrowUp")
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(page.getByRole("menuitem", { name: "New file" })).toBeFocused()
  })

  test("Home and End move to the first and last items", async ({ page }) => {
    await page.keyboard.press("End")
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
    await page.keyboard.press("Home")
    await expect(page.getByRole("menuitem", { name: "New file" })).toBeFocused()
  })

  test("typing a character moves to the next item that starts with it", async ({
    page,
  }) => {
    await page.keyboard.press("d")
    await expect(
      page.getByRole("menuitemradio", { name: "Date" })
    ).toBeFocused()
    await page.waitForTimeout(800)
    await page.keyboard.press("d")
    await expect(page.getByRole("menuitem", { name: "Delete" })).toBeFocused()
  })

  test("typing several characters quickly matches the whole prefix", async ({
    page,
  }) => {
    await page.keyboard.type("sha")
    await expect(page.getByRole("menuitem", { name: "Share" })).toBeFocused()
  })
})

test.describe("activation", () => {
  test("Enter on an item runs it, closes the menu and returns focus", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.focus()
    await page.keyboard.press("Enter")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    expect(await lastAction(page)).toBe("open")
    await expect(menuNamed(page, "File")).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test("Enter and Space click the item once, as a pointer does", async ({
    page,
  }) => {
    await page.evaluate(() => {
      const clicks: string[] = []
      ;(window as unknown as { __clicks: string[] }).__clicks = clicks
      document.addEventListener(
        "click",
        (event) => {
          const item = (event.target as Element).closest("[role^=menuitem]")
          if (item) {
            clicks.push(item.textContent!.trim())
          }
        },
        true
      )
    })
    const clicks = () =>
      page.evaluate(
        () => (window as unknown as { __clicks: string[] }).__clicks
      )
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.focus()
    await page.keyboard.press("Enter")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press(" ")
    expect(await lastAction(page)).toBe("open")
    await expect(menuNamed(page, "File")).toBeHidden()
    await expect(trigger).toBeFocused()
    expect(await trigger.evaluate((el) => el.matches(":focus-visible"))).toBe(
      true
    )

    await page.keyboard.press("Enter")
    const sidebar = page.getByRole("menuitemcheckbox", { name: "Show sidebar" })
    const date = page.getByRole("menuitemradio", { name: "Date" })
    await sidebar.focus()
    await page.keyboard.press("Enter")
    await expect(sidebar).toHaveAttribute("aria-checked", "false")
    await date.focus()
    await page.keyboard.press(" ")
    await expect(date).toHaveAttribute("aria-checked", "true")
    await page.getByRole("menuitem", { name: "Save" }).focus()
    await page.keyboard.press("Enter")
    await expect(menuNamed(page, "File")).toBeVisible()
    expect(await clicks()).toEqual([
      expect.stringMatching(/^Open…/),
      "Show sidebar",
      "Date",
    ])
  })

  test("clicking an item runs it and closes the menu", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    await page.getByRole("menuitem", { name: "Delete" }).click()
    expect(await lastAction(page)).toBe("delete")
    await expect(menuNamed(page, "File")).toBeHidden()
  })

  test("disabled items do nothing", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    // A forced press doesn't wait for a rising sheet.
    await waitForStill(menuNamed(page, "File"))
    await page.getByRole("menuitem", { name: "Save" }).click({ force: true })
    expect(await lastAction(page)).toBe("")
    await expect(menuNamed(page, "File")).toBeVisible()
  })

  test("checkbox items toggle and keep the menu open", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    const sidebar = page.getByRole("menuitemcheckbox", { name: "Show sidebar" })
    await expect(sidebar).toHaveAttribute("aria-checked", "true")
    await sidebar.click()
    await expect(sidebar).toHaveAttribute("aria-checked", "false")
    await expect(menuNamed(page, "File")).toBeVisible()

    await sidebar.focus()
    await page.keyboard.press(" ")
    await expect(sidebar).toHaveAttribute("aria-checked", "true")
  })

  test("radio items select one value and keep the menu open", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "File" }).click()
    const name = page.getByRole("menuitemradio", { name: "Name" })
    const date = page.getByRole("menuitemradio", { name: "Date" })
    await expect(name).toHaveAttribute("aria-checked", "true")
    await date.click()
    await expect(date).toHaveAttribute("aria-checked", "true")
    await expect(name).toHaveAttribute("aria-checked", "false")
    await expect(menuNamed(page, "File")).toBeVisible()
  })

  test("hovering an item highlights it", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    const item = page.getByRole("menuitem", { name: "Open…" })
    await item.hover()
    await expect(item).toHaveAttribute("data-highlighted", "")
    await expect(item).toBeFocused()
  })
})

test.describe("dismissal", () => {
  test("Escape closes the menu and returns focus to the trigger", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.click()
    await page.keyboard.press("Escape")
    await expect(menuNamed(page, "File")).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test("clicking outside closes the menu", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    await page.mouse.click(5, 5)
    await expect(menuNamed(page, "File")).toBeHidden()
  })

  test("a press on empty space returns focus to the trigger", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("menuitem", { name: "New file" })).toBeFocused()
    await page.mouse.click(5, 5)
    await expect(menuNamed(page, "File")).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test(
    "Escape while an input method is composing text leaves the menu open",
    { tag: "@enhancement" },
    async ({ page }) => {
      await page.getByRole("button", { name: "File" }).focus()
      await page.keyboard.press("Enter")
      await expect(
        page.getByRole("menuitem", { name: "New file" })
      ).toBeFocused()
      await composingEscape(page)
      await page.waitForTimeout(100)
      await expect(menuNamed(page, "File")).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(menuNamed(page, "File")).toBeHidden()
    }
  )

  test("pressing a scrollbar outside the menu leaves it open", async ({
    page,
  }) => {
    const scrollbar = await addScroller(page)
    test.skip(!scrollbar, "This browser hides scrollbars in automation.")
    await page.getByRole("button", { name: "File" }).click()
    await expect(menuNamed(page, "File")).toBeVisible()
    await page.mouse.click(scrollbar!.x, scrollbar!.y)
    await page.waitForTimeout(100)
    await expect(menuNamed(page, "File")).toBeVisible()
  })

  test("Tab closes the menu", async ({ page, tab }) => {
    await page.getByRole("button", { name: "File" }).focus()
    await page.keyboard.press("Enter")
    await tab()
    await expect(menuNamed(page, "File")).toBeHidden()
    await expect.poll(() => focusIsWithin(page, "menu")).toBe(false)
  })
})

test.describe("Android's back gesture", { tag: "@enhancement" }, () => {
  test.beforeEach(async ({ browserName, page, open }) => {
    test.skip(browserName !== "chromium", "CloseWatcher is in Chromium only.")
    await emulateAndroidBack(page)
    await open("menu")
    await page.getByRole("button", { name: "File" }).focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("menuitem", { name: "New file" })).toBeFocused()
  })

  test("Back closes the menu and returns focus to the trigger", async ({
    page,
  }) => {
    await pressBack(page)
    await expect(menuNamed(page, "File")).toBeHidden()
    await expect(page.getByRole("button", { name: "File" })).toBeFocused()
  })

  test("Back closes only the submenu, even when the browser asks the menu beneath to close too", async ({
    page,
  }) => {
    await page.keyboard.type("sha")
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused()
    await pressBack(page, { watchers: 2 })
    await expect(menuNamed(page, "Share")).toBeHidden()
    await expect(menuNamed(page, "File")).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Share" })).toBeFocused()
    await expect.poll(() => openCloseWatchers(page)).toBe(1)
    await pressBack(page)
    await expect(menuNamed(page, "File")).toBeHidden()
  })

  test("Back closes nested submenus one at a time, top first", async ({
    page,
  }) => {
    await page.keyboard.type("sha")
    await page.keyboard.press("ArrowRight")
    await page.keyboard.type("mor")
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Embed" })).toBeFocused()
    await pressBack(page, { watchers: 3 })
    await expect(menuNamed(page, "More")).toBeHidden()
    await expect(menuNamed(page, "Share")).toBeVisible()
    await expect.poll(() => openCloseWatchers(page)).toBe(2)
    await pressBack(page)
    await expect(menuNamed(page, "Share")).toBeHidden()
    await expect(menuNamed(page, "File")).toBeVisible()
  })
})

test.describe("submenu", () => {
  test.beforeEach(async ({ page }) => {
    await page.getByRole("button", { name: "File" }).focus()
    await page.keyboard.press("Enter")
    await page.keyboard.type("sha")
    await expect(page.getByRole("menuitem", { name: "Share" })).toBeFocused()
  })

  test(
    "the submenu trigger advertises its menu",
    { tag: "@enhancement" },
    async ({ page }) => {
      const share = page.getByRole("menuitem", { name: "Share" })
      await expect(share).toHaveAttribute("aria-haspopup", "menu")
      await expect(share).toHaveAttribute("aria-expanded", "false")
      await page.keyboard.press("ArrowRight")
      await expect(share).toHaveAttribute("aria-expanded", "true")
    }
  )

  for (const key of ["ArrowRight", "Enter", " "]) {
    const tag = key === " " ? ["@enhancement"] : []
    test(
      `${key === " " ? "Space" : key} opens the submenu and focuses its first item`,
      { tag },
      async ({ page }) => {
        await page.keyboard.press(key)
        await expect(
          page.getByRole("menuitem", { name: "Email" })
        ).toBeFocused()
      }
    )
  }

  test("focus stays in the submenu when its focused element leaves the page", async ({
    page,
  }) => {
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused()
    const submenu = menuNamed(page, "Share")
    await dropFocus(submenu, "remove")
    await expect.poll(() => holdsFocus(submenu)).toBe(true)
    await expect(submenu).toBeVisible()
  })

  test("ArrowLeft closes the submenu and returns focus to its trigger", async ({
    page,
  }) => {
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(menuNamed(page, "Share")).toBeHidden()
    await expect(page.getByRole("menuitem", { name: "Share" })).toBeFocused()
    await expect(menuNamed(page, "File")).toBeVisible()
  })

  test("nested submenus open and run their items", async ({ page }) => {
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused()
    await page.keyboard.press("End")
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Embed" })).toBeFocused()
    await page.keyboard.press("Enter")
    expect(await lastAction(page)).toBe("embed")
    await expect(page.getByRole("menu")).toHaveCount(0)
    await expect(page.getByRole("button", { name: "File" })).toBeFocused()
  })

  test("submenu keyboard navigation stays inside the submenu", async ({
    page,
  }) => {
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused()
    await page.keyboard.press("ArrowUp")
    await expect(page.getByRole("menuitem", { name: "More" })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused()
  })

  test(
    "keys pressed in quick succession are never lost",
    { tag: "@enhancement" },
    async ({ page }) => {
      await page.keyboard.press("ArrowRight")
      await page.keyboard.press("End")
      await page.keyboard.press("ArrowRight")
      await page.keyboard.press("Enter")
      expect(await lastAction(page)).toBe("embed")
    }
  )

  test("clicking outside closes every menu", async ({ page }) => {
    await page.keyboard.press("ArrowRight")
    await page.mouse.click(5, 5)
    await expect(page.getByRole("menu")).toHaveCount(0)
  })
})

test.describe("submenu with a pointer", () => {
  test.beforeEach(({ fixtureOptions }) => {
    test.skip(
      isSheet(fixtureOptions),
      "In a sheet, a submenu opens on a press, in its parent's place."
    )
  })

  test("hovering the submenu trigger opens it", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    await page.getByRole("menuitem", { name: "Share" }).hover()
    await expect(menuNamed(page, "Share")).toBeVisible()
  })

  test("moving diagonally toward the submenu keeps it open", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "File" }).click()
    const share = page.getByRole("menuitem", { name: "Share" })
    await share.hover()
    const submenu = menuNamed(page, "Share")
    await expect(submenu).toBeVisible()

    // Cross the item below Share on the way to the submenu's last item.
    const from = (await share.boundingBox())!
    const to = (await page
      .getByRole("menuitem", { name: "More" })
      .boundingBox())!
    await page.mouse.move(from.x + from.width - 12, from.y + from.height / 2)
    await page.mouse.move(to.x + 12, to.y + to.height / 2, { steps: 12 })

    await expect(submenu).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "More" })).toHaveAttribute(
      "data-highlighted",
      ""
    )
  })

  test("resting on a sibling item on the way to the submenu moves to it after 100ms", async ({
    page,
    open,
  }) => {
    await page.clock.install()
    await open("menu")
    await page.clock.pauseAt((await pageNow(page)) + 1000)
    await page.getByRole("button", { name: "File" }).click()
    const share = (await page
      .getByRole("menuitem", { name: "Share" })
      .boundingBox())!
    await page.mouse.move(
      share.x + share.width - 12,
      share.y + share.height / 2
    )
    await page.clock.runFor(300)
    await expect(menuNamed(page, "Share")).toBeVisible()

    const remove = page.getByRole("menuitem", { name: "Delete" })
    const box = (await remove.boundingBox())!
    await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2, {
      steps: 4,
    })
    await page.clock.runFor(90)
    await expect(remove).not.toBeFocused()
    await page.clock.runFor(60)
    await expect(remove).toBeFocused()
    await page.clock.runFor(300)
    await expect(menuNamed(page, "Share")).toBeHidden()
  })

  test("moving to a sibling item closes the submenu", async ({ page }) => {
    await page.getByRole("button", { name: "File" }).click()
    await page.getByRole("menuitem", { name: "Share" }).hover()
    await expect(menuNamed(page, "Share")).toBeVisible()
    const open = (await page
      .getByRole("menuitem", { name: "Open…" })
      .boundingBox())!
    await page.mouse.move(open.x + 12, open.y + open.height / 2, { steps: 8 })
    await expect(menuNamed(page, "Share")).toBeHidden()
  })

  test("leaving the menu from the submenu trigger before it opens keeps the submenu closed", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "File" }).click()
    const share = (await page
      .getByRole("menuitem", { name: "Share" })
      .boundingBox())!
    const menu = (await menuNamed(page, "File").boundingBox())!
    await page.mouse.move(share.x + 12, share.y + share.height / 2)
    await page.mouse.move(menu.x - 40, share.y + share.height / 2, { steps: 2 })
    await page.waitForTimeout(300)
    await expect(menuNamed(page, "Share")).toBeHidden()
  })

  test("returning to the submenu trigger from a separator opens it", async ({
    page,
    open,
  }) => {
    await page.clock.install()
    await open("menu")
    await page.getByRole("button", { name: "File" }).click()
    const share = (await page
      .getByRole("menuitem", { name: "Share" })
      .boundingBox())!
    const separator = (await menuNamed(page, "File")
      .getByRole("separator")
      .last()
      .boundingBox())!
    const x = share.x + 12
    const y = share.y + share.height / 2
    await page.mouse.move(x, y)
    await page.mouse.move(x, separator.y + separator.height / 2)
    await page.clock.runFor(300)
    await expect(menuNamed(page, "Share")).toBeHidden()
    await page.mouse.move(x, y)
    await page.clock.runFor(300)
    await expect(menuNamed(page, "Share")).toBeVisible()
  })

  test("moving from a submenu trigger straight to another item highlights that item", async ({
    page,
    open,
  }) => {
    await page.clock.install()
    await open("menu")
    await page.getByRole("button", { name: "File" }).click()
    const share = (await page
      .getByRole("menuitem", { name: "Share" })
      .boundingBox())!
    const remove = page.getByRole("menuitem", { name: "Delete" })
    const box = (await remove.boundingBox())!
    await page.mouse.move(share.x + 12, share.y + share.height / 2)
    await page.mouse.move(box.x + 12, box.y + box.height / 2)
    await expect(remove).toBeFocused()
    await page.clock.runFor(300)
    await expect(menuNamed(page, "Share")).toBeHidden()
  })

  test("an item the pointer reaches before the frame after the press keeps focus", async ({
    page,
    open,
  }) => {
    // Paused, so the frame after the press runs once the pointer is on the item.
    await page.clock.install({ time: 0 })
    await page.clock.pauseAt(1000)
    await open("menu")
    await page.getByRole("button", { name: "File" }).click()
    const remove = page.getByRole("menuitem", { name: "Delete" })
    await remove.hover()
    await page.clock.runFor(100)
    await expect(remove).toBeFocused()
  })

  test("a pointermove without movement on an open submenu trigger keeps focus in the submenu", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "File" }).click()
    const share = (await page
      .getByRole("menuitem", { name: "Share" })
      .boundingBox())!
    const x = share.x + 12
    const y = share.y + share.height / 2
    await page.mouse.move(x, y)
    await expect(menuNamed(page, "Share")).toBeVisible()
    await page.keyboard.press("ArrowRight")
    const email = page.getByRole("menuitem", { name: "Email" })
    await expect(email).toBeFocused()
    await page.mouse.move(x, y)
    await expect(email).toBeFocused()
  })

  test("content scrolling under a resting pointer after it leaves a closed submenu trigger keeps focus", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "File" }).click()
    const menu = menuNamed(page, "File")
    await clip(menu, 0)
    const share = (await page
      .getByRole("menuitem", { name: "Share" })
      .boundingBox())!
    const x = share.x + 12
    const y = share.y + share.height / 2
    await page.mouse.move(x, y)
    await expect(menuNamed(page, "Share")).toBeVisible()
    await page.keyboard.press("ArrowRight")
    await expect(page.getByRole("menuitem", { name: "Email" })).toBeFocused()
    await page.keyboard.press("ArrowLeft")
    await expect(menuNamed(page, "Share")).toBeHidden()
    await page.keyboard.press("ArrowDown")
    const remove = page.getByRole("menuitem", { name: "Delete" })
    await expect(remove).toBeFocused()

    await scrollUnder(
      menu,
      page.getByRole("menuitemradio", { name: "Size" }),
      y
    )
    await page.mouse.move(x, y)
    await expect(remove).toBeFocused()
  })

  test("a closed submenu trigger that scrolls under a resting pointer stays closed", async ({
    page,
    open,
  }) => {
    await page.clock.install()
    await open("menu")
    await page.getByRole("button", { name: "File" }).click()
    const menu = menuNamed(page, "File")
    await clip(menu, 60)
    const size = page.getByRole("menuitemradio", { name: "Size" })
    const box = (await size.boundingBox())!
    const x = box.x + 12
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await expect(size).toBeFocused()

    await scrollUnder(menu, page.getByRole("menuitem", { name: "Share" }), y)
    await page.mouse.move(x, y)
    await page.clock.runFor(300)
    await expect(menuNamed(page, "Share")).toBeHidden()
    await expect(size).toBeFocused()
  })
})

test.describe("positioning", () => {
  test.beforeEach(({ fixtureOptions }) => {
    test.skip(
      isSheet(fixtureOptions),
      "A sheet isn't placed against its trigger."
    )
  })

  test("the menu opens below the trigger", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.click()
    const menu = (await menuNamed(page, "File").boundingBox())!
    const anchor = (await trigger.boundingBox())!
    expect(menu.y).toBeGreaterThanOrEqual(anchor.y + anchor.height - 1)
  })

  test("the menu flips above the trigger when there is no room below", async ({
    page,
    open,
  }) => {
    await open("menu", { layout: "bottom" })
    const trigger = page.getByRole("button", { name: "File" })
    await trigger.click()
    const menu = (await menuNamed(page, "File").boundingBox())!
    const anchor = (await trigger.boundingBox())!
    expect(menu.y + menu.height).toBeLessThanOrEqual(anchor.y + 1)
  })

  test("submenus open to the side and flip when there is no room", async ({
    page,
    open,
  }) => {
    await page.getByRole("button", { name: "File" }).click()
    await page.getByRole("menuitem", { name: "Share" }).hover()
    let parent = (await menuNamed(page, "File").boundingBox())!
    let child = (await menuNamed(page, "Share").boundingBox())!
    expect(child.x).toBeGreaterThanOrEqual(parent.x + parent.width - 8)

    await open("menu", { layout: "right" })
    await page.getByRole("button", { name: "File" }).click()
    await page.getByRole("menuitem", { name: "Share" }).hover()
    parent = (await menuNamed(page, "File").boundingBox())!
    child = (await menuNamed(page, "Share").boundingBox())!
    expect(child.x + child.width).toBeLessThanOrEqual(parent.x + 8)
  })
})

test.describe("animation", () => {
  test("the popup animates in from its starting style", async ({
    page,
    open,
    fixtureOptions,
  }) => {
    test.skip(
      isSheet(fixtureOptions),
      "A sheet slides in, with no starting style to fade from."
    )
    await open("menu", { animate: "" })
    await slowTransitions(page)
    await page.getByRole("button", { name: "File" }).click()
    const menu = menuNamed(page, "File")
    await expect(menu).toBeVisible()
    expect(await opacityOf(menu)).toBeLessThan(0.5)
  })

  test("the popup stays mounted while it animates out", async ({
    page,
    open,
  }) => {
    await open("menu", { animate: "" })
    await page.getByRole("button", { name: "File" }).click()
    const menu = menuNamed(page, "File")
    await expect(menu).toBeVisible()
    await transitionedIn(menu)

    await page.getByRole("button", { name: "File" }).click()
    await expect(page.locator("[data-ending-style]")).toHaveCount(1)
    await expect(page.getByRole("menu")).toHaveCount(0)
  })
})
