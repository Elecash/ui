// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest"
import { accordion } from "../src/components/accordion/accordion"
import { fileInput } from "../src/components/file-input/file-input"
import { imageCropper } from "../src/components/image-cropper/image-cropper"
import { input } from "../src/components/input/input"
import { menubar } from "../src/components/menubar/menubar"
import { numberInput } from "../src/components/number-input/number-input"
import { popover } from "../src/components/popover/popover"
import { bind } from "../src/foundation/kernel/part"
import { definePrimitive } from "../src/foundation/kernel/primitive"
import { createAgent } from "../src/page/agent/agent"
import { mount } from "../src/testing"

let cleanups: (() => void)[] = []

afterEach(() => {
  cleanups.forEach((cleanup) => cleanup())
  cleanups = []
  document.body.innerHTML = ""
})

const refusesAgents = (
  _value: unknown,
  details: { source: string; cancel: () => void }
) => {
  if (details.source === "agent") {
    details.cancel()
  }
}

function mountInput(options: Parameters<typeof input>[0], label: string) {
  const instance = input(options)
  const el = document.body.appendChild(document.createElement("input"))
  el.setAttribute("aria-label", label)
  cleanups.push(bind(instance.part("root"), el), () => instance.destroy())
  return instance
}

function mountNumber(
  options: Parameters<typeof numberInput>[0],
  label: string,
  into: HTMLElement = document.body
) {
  const instance = numberInput(options)
  const el = into.appendChild(document.createElement("input"))
  el.setAttribute("aria-label", label)
  cleanups.push(bind(instance.part("control"), el), () => instance.destroy())
  return instance
}

function mountPopover(options: Parameters<typeof popover>[0], text: string) {
  const instance = popover(options)
  const trigger = document.body.appendChild(document.createElement("button"))
  trigger.textContent = text
  const content = document.body.appendChild(document.createElement("div"))
  cleanups.push(
    bind(instance.part("trigger"), trigger),
    bind(instance.part("content"), content),
    () => instance.destroy()
  )
  return instance
}

test("a clear the app cancels fails, and the step after it doesn't run", async () => {
  const note = mountInput(
    { id: "note", defaultValue: "Draft", onValueChange: refusesAgents },
    "Note"
  )
  const price = mountNumber({ id: "price", defaultValue: 5 }, "Price")
  const outcome = await createAgent().act({
    steps: [
      { ref: "Note", action: "clear" },
      { ref: "Price", action: "increment" },
    ],
  })
  expect(outcome.error?.step).toBe(0)
  expect(outcome.error?.message).toMatch(
    /clear on Note \(c\d+\) didn't take: it is still "Draft"\./
  )
  expect(note.get().value).toBe("Draft")
  expect(price.get().value).toBe(5)
})

test("a clear of an empty field passes", async () => {
  mountInput({ id: "note" }, "Note")
  const outcome = await createAgent().act({
    steps: [{ ref: "Note", action: "clear" }],
  })
  expect(outcome.ok).toBe(true)
})

test("a clear of files the app cancels fails", async () => {
  const view = mount(
    fileInput,
    {
      defaultValue: [new File(["a"], "a.pdf")],
      announcement: () => null,
      onValueChange: refusesAgents,
    },
    `<root aria-label="Resume"><trigger>Browse Files</trigger></root>`
  )
  const outcome = await createAgent().act({
    steps: [{ ref: "Resume", action: "clear" }],
  })
  expect(outcome.error?.message).toMatch(
    /clear on Resume \(c\d+\) didn't take\./
  )
  expect(view.api.getValue()).toHaveLength(1)
  view.unmount()
})

test("a close the app cancels fails, and a close of a closed popover passes", async () => {
  const share = mountPopover(
    { id: "share", defaultOpen: true, onOpenChange: refusesAgents },
    "Share"
  )
  mountPopover({ id: "invite" }, "Invite")
  const agent = createAgent()
  const refused = await agent.act({
    steps: [{ ref: "Share", action: "close" }],
  })
  expect(refused.error?.message).toMatch(
    /close on Share \(c\d+\) didn't take: it is still true\./
  )
  expect(share.get().open).toBe(true)
  const closed = await agent.act({
    steps: [{ ref: "Invite", action: "close" }],
  })
  expect(closed.ok).toBe(true)
})

test("a close of a menubar with no menu open passes", async () => {
  const instance = menubar({ id: "editor" })
  const el = document.body.appendChild(document.createElement("div"))
  el.setAttribute("aria-label", "Editor")
  cleanups.push(bind(instance.part("root"), el), () => instance.destroy())
  const outcome = await createAgent().act({
    steps: [{ ref: "Editor", action: "close" }],
  })
  expect(outcome.ok).toBe(true)
})

test("an increment the app turns down and makes itself a moment later passes", async () => {
  const price: ReturnType<typeof numberInput> = mountNumber(
    {
      id: "price",
      defaultValue: 5,
      onValueChange: (value, details) => {
        if (details.source === "agent") {
          details.cancel()
          setTimeout(() => price.api.setValue(value), 50)
        }
      },
    },
    "Price"
  )
  const outcome = await createAgent().act({
    steps: [{ ref: "Price", action: "increment" }],
  })
  expect(outcome.ok).toBe(true)
  expect(price.get().value).toBe(6)
})

test("an increment at the max fails and says what the field holds", async () => {
  const price = mountNumber({ id: "price", defaultValue: 10, max: 10 }, "Price")
  const agent = createAgent()
  const stuck = await agent.act({
    steps: [{ ref: "Price", action: "increment" }],
  })
  expect(stuck.error?.message).toMatch(
    /increment on Price \(c\d+\) changed nothing: it is still 10\./
  )
  const moved = await agent.act({
    steps: [{ ref: "Price", action: "decrement" }],
  })
  expect(moved.ok).toBe(true)
  expect(price.get().value).toBe(9)
})

test("a private field's increment at the max says nothing", async () => {
  const section = document.body.appendChild(document.createElement("div"))
  section.setAttribute("data-agent-secret", "")
  mountNumber({ id: "limit", defaultValue: 10, max: 10 }, "Limit", section)
  const outcome = await createAgent().act({
    steps: [{ ref: "Limit", action: "increment" }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps).toEqual([
    { step: 0, ref: expect.any(String), result: false },
  ])
})

function mountAccordion(options: Parameters<typeof accordion>[0]) {
  const instance = accordion(options)
  const item = document.body.appendChild(document.createElement("div"))
  const trigger = item.appendChild(document.createElement("button"))
  trigger.textContent = "Refunds"
  cleanups.push(
    bind(instance.part("item", { value: "refunds" }), item),
    bind(instance.part("trigger", { value: "refunds" }), trigger),
    () => instance.destroy()
  )
  return instance
}

test("an open the app cancels fails and says what the accordion holds", async () => {
  const faq = mountAccordion({ id: "faq", onValueChange: refusesAgents })
  const outcome = await createAgent().act({
    steps: [{ ref: "accordion", action: "open", args: ["refunds"] }],
  })
  expect(outcome.error?.message).toMatch(
    /open on .+ \(c\d+\) changed nothing: it is still \[\]\./
  )
  expect(faq.get().value).toEqual([])
})

test("an open of a section that is open already passes", async () => {
  mountAccordion({ id: "faq", defaultValue: ["refunds"] })
  const outcome = await createAgent().act({
    steps: [{ ref: "accordion", action: "open", args: ["refunds"] }],
  })
  expect(outcome.ok).toBe(true)
})

test("a set to the value a field already holds passes and says so", async () => {
  mountNumber({ id: "volume", defaultValue: 50 }, "Volume")
  const outcome = await createAgent().act({
    steps: [{ ref: "Volume", action: "setValue", args: [50] }],
  })
  expect(outcome.ok).toBe(true)
  expect(outcome.steps[0].result).toMatch(
    /^Volume \(c\d+\) is already 50, so nothing changed\.$/
  )
})

test("a zoom to the level a cropper already shows passes and says so", async () => {
  const instance = imageCropper({ id: "avatar", src: "photo.png" })
  const el = document.body.appendChild(document.createElement("div"))
  el.setAttribute("aria-label", "Avatar")
  cleanups.push(bind(instance.part("root"), el), () => instance.destroy())
  instance.api.internal.loaded({
    naturalWidth: 400,
    naturalHeight: 300,
  } as HTMLImageElement)
  const agent = createAgent()
  const zoomed = await agent.act({
    steps: [{ ref: "Avatar", action: "setZoom", args: [1.5] }],
  })
  expect(zoomed.ok).toBe(true)
  const again = await agent.act({
    steps: [{ ref: "Avatar", action: "setZoom", args: [1.5] }],
  })
  expect(again.ok).toBe(true)
  expect(again.steps[0].result).toMatch(
    /^Avatar \(c\d+\) is already zoom 1\.5, so nothing changed\.$/
  )
})

test("an app's own action that answers false and changes nothing fails", async () => {
  const counter = definePrimitive({
    name: "counter",
    options: {},
    state: () => ({ count: 0 }),
    api: (context) => ({
      bump: (by: unknown) =>
        by === 1 && (context.store.set({ count: 1 }), true),
    }),
    slots: (slot) => ({
      root: slot({ attrs: () => ({ role: "group" }) }),
    }),
    agent: { actions: ["bump"] },
  })
  const instance = counter({ id: "counter" })
  const el = document.body.appendChild(document.createElement("div"))
  el.setAttribute("aria-label", "Counter")
  cleanups.push(bind(instance.part("root"), el), () => instance.destroy())
  const agent = createAgent()
  const stuck = await agent.act({
    steps: [{ ref: "Counter", action: "bump", args: [99] }],
  })
  expect(stuck.error?.message).toMatch(
    /^bump on Counter \(c\d+\) changed nothing\.$/
  )
  const moved = await agent.act({
    steps: [{ ref: "Counter", action: "bump", args: [1] }],
  })
  expect(moved.ok).toBe(true)
})
