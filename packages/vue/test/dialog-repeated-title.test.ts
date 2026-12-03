// @vitest-environment jsdom
import { createApp, defineComponent, h, nextTick, ref } from "vue"
import { expect, test } from "vitest"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "../src/dialog"

Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}

test("a dialog with a title and a description in each of two sections opens and settles", async () => {
  const open = ref(false)
  const el = document.body.appendChild(document.createElement("div"))
  const app = createApp(
    defineComponent({
      setup: () => () =>
        h(
          Dialog,
          {
            open: open.value,
            "onUpdate:open": (next: boolean) => (open.value = next),
          },
          () =>
            h(DialogContent, null, () =>
              [1, 2].map((number) =>
                h("section", { key: number }, [
                  h(DialogTitle, null, () => `Note ${number}`),
                  h(DialogDescription, null, () => `Text ${number}`),
                ])
              )
            )
        ),
    })
  )
  app.mount(el)
  open.value = true
  await new Promise((resolve) => setTimeout(resolve, 10))
  await nextTick()
  const content = el.querySelector("[data-slot='dialog-content']")!
  const title = el.querySelector("[data-slot='dialog-title']")!
  expect(content.getAttribute("aria-labelledby")).toBe(title.id)
  app.unmount()
  el.remove()
})
