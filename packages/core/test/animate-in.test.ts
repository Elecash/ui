// @vitest-environment jsdom
import { expect, test, vi } from "vitest"
import { checkbox, checkboxGroup } from "../src/components/checkbox/checkbox"
import { bind } from "../src/foundation/kernel/part"
import {
  animateEntering,
  animateIn,
  animateOut,
} from "../src/foundation/motion/presence"

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

const transition = (target: Element, transitionProperty = "opacity") =>
  ({
    transitionProperty,
    effect: { target },
    finish: vi.fn(),
  }) as unknown as Animation

test("an enter jumps the transitions its starting style starts, inside the element too", async () => {
  const el = document.createElement("span")
  const path = el.appendChild(document.createElement("i"))
  const hover = transition(path, "color")
  const enter = transition(path)
  el.getAnimations = (options) =>
    !options?.subtree
      ? []
      : el.hasAttribute("data-starting-style")
        ? [hover, enter]
        : [hover]
  const stop = animateIn(el)
  await nextFrame()
  expect(enter.finish).toHaveBeenCalledOnce()
  expect(hover.finish).not.toHaveBeenCalled()
  expect(el.hasAttribute("data-starting-style")).toBe(true)
  stop()
})

test("elements that enter together read their transitions after the calls, all before any is finished", async () => {
  const calls: string[] = []
  const els = Array.from({ length: 3 }, (_, index) => {
    const el = document.createElement("span")
    const enter = transition(el)
    vi.mocked(enter.finish).mockImplementation(() =>
      calls.push(`finish ${index}`)
    )
    el.getAnimations = () => {
      calls.push(`read ${index}`)
      return [enter]
    }
    return el
  })
  const stops = els.map((el) => animateEntering(el))
  expect(calls).toEqual([])
  await nextFrame()
  expect(calls).toEqual([
    "read 0",
    "read 1",
    "read 2",
    "finish 0",
    "finish 1",
    "finish 2",
  ])
  stops.forEach((stop) => stop())
})

test("the indicators a parent checkbox checks read their transitions once, after the binds", async () => {
  const group = checkboxGroup({ id: "g", allValues: ["a", "b", "c"] })
  const children = ["a", "b", "c"].map((value) => {
    const child = checkbox({ id: value, value, group: () => group.api })
    bind(
      child.part("root"),
      document.body.appendChild(document.createElement("button"))
    )
    return child
  })
  const parent = checkbox({ id: "p", parent: true, group: () => group.api })
  parent.api.toggle({ reason: "press" })
  let reads = 0
  const enters: Animation[] = []
  const unbinds = children.map((child) => {
    const el = document.body.appendChild(document.createElement("span"))
    const enter = transition(el)
    enters.push(enter)
    el.getAnimations = () => {
      reads++
      return el.hasAttribute("data-starting-style") ? [enter] : []
    }
    return bind(child.part("indicator", {}), el)
  })
  expect(reads).toBe(0)
  await nextFrame()
  expect(reads).toBe(3)
  enters.forEach((enter) => expect(enter.finish).toHaveBeenCalledOnce())
  unbinds.forEach((unbind) => unbind?.())
  document.body.replaceChildren()
})

test("an enter stopped in the same task finishes nothing", async () => {
  const el = document.createElement("span")
  const enter = transition(el)
  el.getAnimations = () => [enter]
  animateEntering(el)()
  await nextFrame()
  expect(enter.finish).not.toHaveBeenCalled()
})

test("an enter leaves an element alone while a transition of its own runs", async () => {
  const el = document.createElement("span")
  const leaving = transition(el)
  const back = transition(el)
  el.getAnimations = () =>
    el.hasAttribute("data-starting-style") ? [leaving, back] : [leaving]
  const stop = animateIn(el)
  await nextFrame()
  expect(back.finish).not.toHaveBeenCalled()
  stop()
})

test("an enter lets a transition inside ease back from where its exit left it", async () => {
  const el = document.createElement("span")
  const path = el.appendChild(document.createElement("i"))
  const leaving = transition(path)
  const back = transition(path)
  el.getAnimations = () =>
    el.hasAttribute("data-starting-style") ? [back] : [leaving]
  const stop = animateIn(el)
  await nextFrame()
  expect(back.finish).not.toHaveBeenCalled()
  stop()
})

test("an enter that exits in the same task jumps to its start before the exit", () => {
  const el = document.createElement("span")
  const enter = transition(el)
  let startingStyle: boolean | undefined
  vi.mocked(enter.finish).mockImplementation(() => {
    startingStyle = el.hasAttribute("data-starting-style")
  })
  el.getAnimations = () =>
    el.hasAttribute("data-starting-style") ? [enter] : []
  const stopEnter = animateEntering(el)
  const stopExit = animateOut(el, () => {})
  expect(enter.finish).toHaveBeenCalledOnce()
  expect(startingStyle).toBe(true)
  stopExit()
  stopEnter()
})

test("an element already showing jumps to its start at the call, before anything inside changes", () => {
  const el = document.createElement("div")
  const item = el.appendChild(document.createElement("div"))
  const enter = transition(item)
  el.getAnimations = () =>
    el.hasAttribute("data-starting-style") ? [enter] : []
  const stop = animateIn(el)
  expect(enter.finish).toHaveBeenCalledOnce()
  item.setAttribute("data-highlighted", "")
  stop()
})

test("a transition that starts inside an entering element after its call plays", async () => {
  const el = document.createElement("div")
  const item = el.appendChild(document.createElement("div"))
  const enter = transition(el)
  const highlight = transition(item, "background-color")
  el.getAnimations = () =>
    item.hasAttribute("data-highlighted") ? [enter, highlight] : [enter]
  const stop = animateEntering(el)
  item.setAttribute("data-highlighted", "")
  await nextFrame()
  expect(enter.finish).toHaveBeenCalledOnce()
  expect(highlight.finish).not.toHaveBeenCalled()
  stop()
})

test("a transition that can't finish leaves the others to finish", async () => {
  const el = document.createElement("span")
  const stuck = transition(el, "width")
  const enter = transition(el)
  vi.mocked(stuck.finish).mockImplementation(() => {
    throw new DOMException("", "InvalidStateError")
  })
  el.getAnimations = () => [stuck, enter]
  const stop = animateEntering(el)
  await nextFrame()
  expect(enter.finish).toHaveBeenCalledOnce()
  stop()
})

test("an enter waits for an animation held paused at its start, like a sheet's open, past its own duration", () => {
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "requestAnimationFrame",
      "cancelAnimationFrame",
    ],
  })
  const el = document.createElement("div")
  const open = {
    playState: "paused",
    startTime: null,
    currentTime: 0,
    pending: false,
    effect: { getComputedTiming: () => ({ endTime: 300, localTime: 0 }) },
    finished: new Promise(() => {}),
  } as unknown as Animation
  el.getAnimations = () => [open]
  const done = vi.fn()
  const stop = animateIn(el, done)
  vi.advanceTimersByTime(500)
  expect(done).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1000)
  expect(done).toHaveBeenCalledOnce()
  stop()
  vi.useRealTimers()
})
