import { flushSync, mount, unmount } from "svelte"
import { afterEach, expect, test } from "vitest"
import App, { type StepperApp } from "./apps/stepper-app.svelte"

let done = () => {}
afterEach(() => done())

async function setup(bound = false, keep = false) {
  const target = document.createElement("div")
  document.body.append(target)
  const props = $state<{ api?: StepperApp; bound: boolean; keep: boolean }>({
    api: undefined,
    bound,
    keep,
  })
  const app = mount(App, { target, props })
  flushSync()
  done = () => {
    unmount(app)
    target.remove()
  }
  const settle = async () => {
    flushSync()
    await new Promise((resolve) => setTimeout(resolve))
    flushSync()
  }
  await settle()
  const trigger = (value: string) =>
    [
      ...target.querySelectorAll<HTMLElement>('[data-slot="stepper-trigger"]'),
    ].find((el) => el.textContent === value)!
  return {
    api: props.api!,
    settle,
    trigger,
    panel: () =>
      target.querySelector('[data-slot="stepper-panel"]:not([hidden])')
        ?.textContent,
    panels: () => target.querySelectorAll('[data-slot="stepper-panel"]').length,
    next: () =>
      target.querySelector<HTMLElement>('[data-slot="stepper-next"]')!,
  }
}

test("bind:value follows Next without writing state while options are handed over", async () => {
  const s = await setup(true)
  s.next().click()
  await s.settle()
  expect(s.api.get()).toBe("b")
  expect(s.panel()).toBe("b panel")
})

test("a step marked completed after mount puts the one after it in reach", async () => {
  const s = await setup()
  expect(s.trigger("c").getAttribute("aria-disabled")).toBe("true")
  s.api.steps[1]!.completed = true
  await s.settle()
  expect(s.trigger("c").getAttribute("aria-disabled")).toBeNull()
})

test("a step disabled after mount disables Next before it", async () => {
  const s = await setup()
  s.next().click()
  await s.settle()
  s.api.steps[2]!.disabled = true
  await s.settle()
  expect(s.next().getAttribute("aria-disabled")).toBe("true")
})

test("when the current step leaves, the one before it becomes current", async () => {
  const s = await setup()
  s.next().click()
  await s.settle()
  s.api.steps = s.api.steps.filter((step) => step.value !== "b")
  await s.settle()
  expect(s.trigger("a").getAttribute("aria-current")).toBe("step")
  expect(s.trigger("a").getAttribute("tabindex")).toBe("0")
  expect(s.panel()).toBe("a panel")
})

test("while bound, a step that leaves hands current to the one before it", async () => {
  const s = await setup(true)
  s.next().click()
  await s.settle()
  s.next().click()
  await s.settle()
  s.api.steps = s.api.steps.filter((step) => step.value !== "c")
  await s.settle()
  expect(s.trigger("b").getAttribute("aria-current")).toBe("step")
  s.api.set(null)
  await s.settle()
  expect(s.trigger("a").getAttribute("aria-current")).toBe("step")
})

test("keepMounted panels stay in the page while their step isn't current", async () => {
  const s = await setup(false, true)
  expect(s.panels()).toBe(3)
  expect(s.panel()).toBe("a panel")
})
