// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { budgets } from "../../../tests/perf/budgets"
import { field } from "../src/components/field/field"
import { input, textarea } from "../src/components/input/input"
import { passwordInput } from "../src/components/password-input/password-input"
import { radioGroup } from "../src/components/radio/radio"
import { onDocument } from "../src/foundation/kernel/events"
import { bind } from "../src/foundation/kernel/part"

const host = { by: "framework", attaches: "all" } as const

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

test("document listeners share one listener per type and run in the order they were added", () => {
  const add = vi.spyOn(document, "addEventListener")
  const remove = vi.spyOn(document, "removeEventListener")
  const heard: string[] = []
  const offA = onDocument(document, "keydown", () => heard.push("a"))
  const offB = onDocument(document, "keydown", () => heard.push("b"))
  const offCapture = onDocument(
    document,
    "keydown",
    () => heard.push("c"),
    true
  )
  expect(add).toHaveBeenCalledTimes(2)
  document.dispatchEvent(new KeyboardEvent("keydown"))
  expect(heard).toEqual(["c", "a", "b"])
  offA()
  offB()
  offCapture()
  expect(remove).toHaveBeenCalledTimes(2)
})

test("a document listener added while an event runs waits for the next, one removed is skipped, and one that throws stops none", () => {
  const reported = vi.fn()
  vi.stubGlobal("reportError", reported)
  const heard: string[] = []
  let offLate = () => {}
  const offFirst = onDocument(document, "click", () => {
    heard.push("first")
    offSecond()
    offLate = onDocument(document, "click", () => heard.push("late"))
  })
  const offSecond = onDocument(document, "click", () => heard.push("second"))
  const offThrows = onDocument(document, "click", () => {
    throw new Error("listener")
  })
  const offLast = onDocument(document, "click", () => heard.push("last"))
  document.dispatchEvent(new MouseEvent("click"))
  expect(heard).toEqual(["first", "last"])
  expect(reported).toHaveBeenCalledOnce()
  for (const off of [offFirst, offThrows, offLast, offLate]) {
    off()
  }
  vi.unstubAllGlobals()
})

test("without reportError, a document listener that throws still runs the rest and rethrows its own error", () => {
  vi.useFakeTimers()
  vi.stubGlobal("reportError", undefined)
  const heard: string[] = []
  const error = new Error("listener")
  const offThrows = onDocument(document, "click", () => {
    throw error
  })
  const offLast = onDocument(document, "click", () => heard.push("last"))
  document.dispatchEvent(new MouseEvent("click"))
  expect(heard).toEqual(["last"])
  expect(() => vi.runAllTimers()).toThrow(error)
  offThrows()
  offLast()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function bindControls(from: number, to: number) {
  const unbinds: (() => void)[] = []
  for (let i = from; i < to; i++) {
    const text = document.body.appendChild(document.createElement("input"))
    unbinds.push(bind(input({ id: `i${i}` }).part("root"), text, host))
    const area = document.body.appendChild(document.createElement("textarea"))
    unbinds.push(bind(textarea({ id: `t${i}` }).part("root"), area, host))
    const root = document.body.appendChild(document.createElement("div"))
    root.append(document.createElement("input"))
    unbinds.push(field({ id: `f${i}` }).api.internal.bindRoot(root))
    const group = document.body.appendChild(document.createElement("div"))
    unbinds.push(bind(radioGroup({ id: `r${i}` }).part("group"), group, host))
    const password = document.body.appendChild(document.createElement("input"))
    unbinds.push(
      bind(passwordInput({ id: `p${i}` }).part("control"), password, host)
    )
  }
  return () => unbinds.forEach((unbind) => unbind())
}

// Same bound at every size, so a listener per control fails at the larger one.
for (const n of [10, 500]) {
  test(`binding ${n} more of each form control adds no document listener (n=${n})`, async () => {
    // The first of each adds the listeners every later one shares.
    const unbindFirst = bindControls(0, 1)
    await Promise.resolve()
    const add = vi.spyOn(document, "addEventListener")
    const remove = vi.spyOn(document, "removeEventListener")
    const unbind = bindControls(1, n + 1)
    await Promise.resolve()
    unbind()
    const budget = budgets["forms.mount"].counts.documentListeners
    expect(add.mock.calls.length, "See tests/perf/README.md#forms-mount.").toBe(
      budget
    )
    expect(
      remove.mock.calls.length,
      "See tests/perf/README.md#forms-mount."
    ).toBe(budget)
    unbindFirst()
  })
}
