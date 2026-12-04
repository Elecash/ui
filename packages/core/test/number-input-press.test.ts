// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import { numberInput } from "../src/components/number-input/number-input"
import { mount, rerenderOf } from "../src/testing/mount"

afterEach(() => document.body.replaceChildren())

const markup = `<root><group><decrement>Less</decrement><control as="input" aria-label="Quantity"></control><increment>More</increment></group></root>`

const tap = (type: string) =>
  new PointerEvent(type, {
    pointerId: 1,
    pointerType: "touch",
    isPrimary: true,
    button: 0,
    buttons: type === "pointerup" ? 0 : 1,
    bubbles: true,
    cancelable: true,
  })

function mountControlled(options: Record<string, unknown> = {}) {
  const onValueCommit = vi.fn()
  const asked: (number | null)[] = []
  const view = mount(
    numberInput,
    {
      value: 4,
      max: 5,
      onValueChange: (value: number | null) => asked.push(value),
      onValueCommit,
      ...options,
    },
    markup
  )
  const passBack = () => rerenderOf(view).setOptions({ value: asked.at(-1) })
  return { view, onValueCommit, passBack }
}

const commits = (onValueCommit: ReturnType<typeof vi.fn>) =>
  onValueCommit.mock.calls.map(([value, details]) => [value, details.reason])

test("a controlled value commits a key's press on a step button before its owner passes it back", () => {
  const { view, onValueCommit, passBack } = mountControlled()
  view.part("increment")!.dispatchEvent(new MouseEvent("click", { detail: 0 }))
  passBack()
  view.part("decrement")!.dispatchEvent(new MouseEvent("click", { detail: 0 }))
  passBack()
  expect(commits(onValueCommit)).toEqual([
    [5, "increment-press"],
    [4, "decrement-press"],
  ])
  view.unmount()
})

test("a controlled value commits a tap on a step button before its owner passes it back", () => {
  const { view, onValueCommit, passBack } = mountControlled()
  view.part("increment")!.dispatchEvent(tap("pointerdown"))
  view.part("increment")!.dispatchEvent(tap("pointerup"))
  passBack()
  expect(commits(onValueCommit)).toEqual([[5, "increment-press"]])
  view.unmount()
})

test("a press whose step is refused, at a bound or canceled, commits nothing", () => {
  const { view, onValueCommit } = mountControlled({
    value: 5,
    onValueChange: (_value: number | null, details: { cancel: () => void }) =>
      details.cancel(),
  })
  view.part("increment")!.dispatchEvent(new MouseEvent("click", { detail: 0 }))
  view.part("decrement")!.dispatchEvent(new MouseEvent("click", { detail: 0 }))
  expect(onValueCommit).not.toHaveBeenCalled()
  view.unmount()
})
