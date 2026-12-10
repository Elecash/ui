// @vitest-environment jsdom
// A popup's parent that sets the content's finalFocus and closes it in one
// change gets that finalFocus, as in React, not the one the content had.
import { afterEach, expect, test } from "vitest"
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type App,
  type Component,
} from "vue"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTrigger,
} from "../src/alert-dialog"
import { Dialog, DialogContent, DialogTrigger } from "../src/dialog"
import { Drawer, DrawerContent, DrawerTrigger } from "../src/drawer"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"
import { Select, SelectContent, SelectTrigger } from "../src/select"

Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let app: App | undefined

afterEach(() => {
  app?.unmount()
  app = undefined
  document.body.replaceChildren()
})

const popups: Record<string, [Component, Component, Component]> = {
  popover: [Popover, PopoverTrigger, PopoverContent],
  dialog: [Dialog, DialogTrigger, DialogContent],
  "alert dialog": [AlertDialog, AlertDialogTrigger, AlertDialogContent],
  drawer: [Drawer, DrawerTrigger, DrawerContent],
  menu: [Menu, MenuTrigger, MenuContent],
  select: [Select, SelectTrigger, SelectContent],
}

async function settle() {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 10))
    await nextTick()
  }
}

async function mount(name: string, handoff: boolean) {
  const [Root, Trigger, Content] = popups[name]!
  const open = ref(false)
  const none = ref(false)
  const close = () => {
    none.value = handoff
    open.value = false
  }
  const inside =
    name === "menu"
      ? h(
          MenuItem,
          { value: "close", closeOnSelect: false, onSelect: close },
          () => "Close"
        )
      : h("button", { id: "close", onClick: close }, "Close")
  app = createApp(
    defineComponent(
      () => () =>
        h(
          Root,
          {
            open: open.value,
            "onUpdate:open": (value: boolean) => (open.value = value),
          },
          () => [
            h(Trigger, { id: "trigger" }, () => "Open"),
            h(
              Content,
              {
                "aria-label": "Popup",
                finalFocus: none.value ? "none" : "trigger",
              },
              () => inside
            ),
          ]
        )
    )
  )
  const host = document.createElement("div")
  // jsdom can't show a popover, keeps it display: none and won't focus in it.
  const style = document.createElement("style")
  style.textContent = "[popover] { display: block !important }"
  document.body.append(style, host)
  app.mount(host)
  const trigger = document.getElementById("trigger")!
  trigger.focus()
  open.value = true
  await settle()
  const item = document.querySelector<HTMLElement>(
    '#close, [data-slot="menu-item"]'
  )!
  item.focus()
  expect(document.activeElement).toBe(item)
  item.click()
  await settle()
  return trigger
}

test.each(Object.keys(popups))(
  "a %s closed with finalFocus none in the same change keeps focus off the trigger",
  async (name) => {
    const trigger = await mount(name, true)
    expect(document.activeElement).not.toBe(trigger)
  }
)

test.each(Object.keys(popups))(
  "a %s closed with finalFocus trigger returns focus to it",
  async (name) => {
    const trigger = await mount(name, false)
    expect(document.activeElement).toBe(trigger)
  }
)

test("a popover closed as another opens in the same change leaves the new one open", async () => {
  const first = ref(false)
  const second = ref(false)
  const swap = () => {
    first.value = false
    second.value = true
  }
  const popover = (id: string, open: typeof first, inside: () => unknown) =>
    h(
      Popover,
      {
        open: open.value,
        "onUpdate:open": (value: boolean) => (open.value = value),
      },
      () => [
        h(PopoverTrigger, { id }, () => id),
        h(PopoverContent, { "aria-label": id }, inside),
      ]
    )
  app = createApp(
    defineComponent(
      () => () =>
        h("div", [
          popover("a", first, () =>
            h("button", { id: "swap", onClick: swap }, "Swap")
          ),
          popover("b", second, () => h("button", { id: "inside" }, "Inside")),
        ])
    )
  )
  const host = document.createElement("div")
  const style = document.createElement("style")
  style.textContent = "[popover] { display: block !important }"
  document.body.append(style, host)
  app.mount(host)
  document.getElementById("a")!.focus()
  first.value = true
  await settle()
  const button = document.getElementById("swap")!
  button.focus()
  button.click()
  await settle()
  expect(second.value).toBe(true)
  expect(document.activeElement).not.toBe(document.getElementById("a"))
})
