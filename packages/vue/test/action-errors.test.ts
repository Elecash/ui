// @vitest-environment jsdom
// An action is a prop, so its part gets the Promise, and what it fails with
// still reaches Vue's error handling once, like any other listener's.
import { definePrimitive } from "@ui-sdk/core"
import { afterEach, expect, test } from "vitest"
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  onErrorCaptured,
  type App,
  type VNode,
} from "vue"
import { Button } from "../src/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxCreate,
  ComboboxInput,
  ComboboxList,
} from "../src/combobox"
import { Command, CommandItem, CommandList } from "../src/command"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "../src/dialog"
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "../src/drawer"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "../src/menu"
import { Popover, PopoverContent, PopoverTrigger } from "../src/popover"
import { createParts } from "../src/primitive"
import { createToaster, ToastRegion } from "../src/toast"
import { Tree, TreeItem, TreeItemLabel } from "../src/tree"

Element.prototype.getAnimations ??= () => []
HTMLElement.prototype.showPopover ??= function () {}
HTMLElement.prototype.hidePopover ??= function () {}
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let app: App | undefined
let errors: unknown[] = []

afterEach(() => {
  app?.unmount()
  app = undefined
  errors = []
  document.body.replaceChildren()
})

async function mount(render: () => VNode) {
  app = createApp({ render })
  app.config.errorHandler = (error) => errors.push(error)
  app.mount(document.body.appendChild(document.createElement("div")))
  await nextTick()
  await settled()
}

const settled = () => new Promise((resolve) => setTimeout(resolve))

const named = (name: string) =>
  [
    ...document.querySelectorAll<HTMLElement>(
      "button, [role=menuitem], [role=option], [role=treeitem]"
    ),
  ].find((element) => element.textContent === name)!

async function press(name: string) {
  named(name).click()
  await settled()
}

const offline = new Error("Offline")
const failures = {
  throws: () => {
    throw offline
  },
  "rejects with": () => Promise.reject(offline),
}

// A part that awaits its `onRun` prop, and a root that awaits its `onRun` option.
const runner = definePrimitive({
  name: "runner",
  options: { onRun: "action" },
  state: (_options: { onRun?: () => unknown }) => ({}),
  api: ({ options }) => ({
    run: (action = options().onRun) =>
      Promise.resolve(action?.()).catch(() => {}),
  }),
  slots: (slot) => ({
    root: slot<{}>({
      on: { click: (_event, { api }) => api.run() },
    }),
    step: slot<{ onRun?: () => unknown }>({
      props: { onRun: "action" },
      on: {
        click: (_event, { api, props }) => api.run(props.onRun),
      },
    }),
  }),
})
const { Root: Runner } = createParts(runner, { root: "button" })
const { Root: Steps, Step } = createParts(runner, { step: "button" })

test("a Button's @click that returns a lazy thenable runs it once", async () => {
  let runs = 0
  const query = {
    then(resolve: (value: unknown) => void, reject: (error: unknown) => void) {
      runs++
      return Promise.resolve().then(resolve, reject)
    },
  }
  await mount(() => h(Button, { onClick: () => query }, () => "Save"))
  await press("Save")
  expect(runs).toBe(1)
})

for (const [how, fail] of Object.entries(failures)) {
  test(`what a Button's @click ${how} reaches the error handler and its error`, async () => {
    await mount(() =>
      h(
        Button,
        { onClick: fail },
        {
          default: ({ state }: { state: { error: unknown } }) =>
            state.error ? "Retry" : "Save",
        }
      )
    )
    await press("Save")
    expect(errors).toEqual([offline])
    expect(named("Retry")).toBeTruthy()
  })

  test(`what a dialog Close's @action ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Dialog, { defaultOpen: true }, () =>
        h(DialogContent, null, () => [
          h(DialogTitle, null, () => "Draft"),
          h(DialogClose, { onAction: fail }, () => "Save"),
        ])
      )
    )
    await press("Save")
    expect(errors).toEqual([offline])
  })

  test(`what a drawer Close's @action ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Drawer, { defaultOpen: true }, () =>
        h(DrawerContent, null, () => [
          h(DrawerTitle, null, () => "Draft"),
          h(DrawerClose, { onAction: fail }, () => "Save"),
        ])
      )
    )
    await press("Save")
    expect(errors).toEqual([offline])
  })

  test(`what a toast's action and cancel ${how} reaches the error handler`, async () => {
    const toaster = createToaster()
    await mount(() => h(ToastRegion, { toaster }))
    toaster("Deleted", {
      duration: Infinity,
      action: { label: "Undo", onAction: fail },
      cancel: { label: "Keep", onCancel: fail },
    })
    await nextTick()
    await press("Undo")
    await press("Keep")
    expect(errors).toEqual([offline, offline])
  })

  test(`what a menu item's @select ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Menu, { defaultOpen: true }, () => [
        h(MenuTrigger, null, () => "Open"),
        h(MenuContent, null, () =>
          h(MenuItem, { onSelect: fail }, () => "Save")
        ),
      ])
    )
    await press("Save")
    expect(errors).toEqual([offline])
  })

  test(`what a menu's @action ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Menu, { defaultOpen: true, onAction: fail }, () => [
        h(MenuTrigger, null, () => "Open"),
        h(MenuContent, null, () =>
          h(MenuItem, { value: "save" }, () => "Save")
        ),
      ])
    )
    await press("Save")
    expect(errors).toEqual([offline])
  })

  test(`what a command item's @select ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Command, { "aria-label": "Commands" }, () =>
        h(CommandList, null, () =>
          h(CommandItem, { value: "save", onSelect: fail }, () => "Save")
        )
      )
    )
    await press("Save")
    expect(errors).toEqual([offline])
  })

  test(`what a command's @action ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Command, { "aria-label": "Commands", onAction: fail }, () =>
        h(CommandList, null, () =>
          h(CommandItem, { value: "save" }, () => "Save")
        )
      )
    )
    await press("Save")
    expect(errors).toEqual([offline])
  })

  test(`what a combobox's @create ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Combobox, null, () => [
        h(ComboboxInput, { "aria-label": "Country" }),
        h(ComboboxContent, null, () =>
          h(ComboboxList, null, () => h(ComboboxCreate, { onCreate: fail }))
        ),
      ])
    )
    const input = document.querySelector("input")!
    input.focus()
    input.value = "Atlantis"
    input.dispatchEvent(new InputEvent("input", { bubbles: true }))
    await settled()
    await press("Create “Atlantis”")
    expect(errors).toEqual([offline])
  })

  test(`what a tree's @action ${how} reaches the error handler`, async () => {
    await mount(() =>
      h(Tree, { "aria-label": "Files", onAction: fail }, () =>
        h(TreeItem, { value: "readme" }, () =>
          h(TreeItemLabel, null, () => "README")
        )
      )
    )
    await press("README")
    expect(errors).toEqual([offline])
  })
}

test("what a generated root's action rejects with reaches the error handler", async () => {
  await mount(() => h(Runner, { onRun: failures["rejects with"] }, () => "Run"))
  await press("Run")
  expect(errors).toEqual([offline])
})

test("what a generated part's action rejects with reaches the error handler", async () => {
  await mount(() =>
    h(Steps, null, () =>
      h(Step, { onRun: failures["rejects with"] }, () => "Step")
    )
  )
  await press("Step")
  expect(errors).toEqual([offline])
})

test("a parent's onErrorCaptured hears what a Button's @click rejects with", async () => {
  const captured: unknown[] = []
  const Form = defineComponent({
    setup(_, { slots }) {
      onErrorCaptured((error) => {
        captured.push(error)
        return false
      })
      return () => slots.default?.()
    },
  })
  await mount(() =>
    h(Form, null, () =>
      h(Button, { onClick: failures["rejects with"] }, () => "Save")
    )
  )
  await press("Save")
  expect(captured).toEqual([offline])
  expect(errors).toEqual([])
})

const trigger = (
  triggerProps: Record<string, unknown>,
  buttonProps: Record<string, unknown>
) =>
  h(Popover, null, () => [
    h(PopoverTrigger, triggerProps, {
      render: ({ props }: { props: Record<string, unknown> }) =>
        h(Button, { ...props, ...buttonProps }, () => "Share"),
    }),
    h(PopoverContent, null, () => "Share this page"),
  ])

test("what a trigger's @click throws reaches the error handler from a Button it renders as", async () => {
  await mount(() => trigger({ onClick: failures.throws }, {}))
  await press("Share")
  expect(errors).toEqual([offline])
})

test("a Button's @click that throws doesn't stop the trigger it renders from opening", async () => {
  await mount(() =>
    h(Popover, null, () => [
      h(PopoverTrigger, null, {
        render: ({ props }: { props: Record<string, unknown> }) =>
          h(
            Button,
            { ...props, onClick: [failures.throws, props.onClick] },
            () => "Share"
          ),
      }),
      h(PopoverContent, null, () => "Share this page"),
    ])
  )
  await press("Share")
  expect(errors).toEqual([offline])
  expect(named("Share").getAttribute("aria-expanded")).toBe("true")
})
