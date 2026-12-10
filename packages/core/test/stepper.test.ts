import { describe, expect, test, vi } from "vitest"
import { stepper } from "../src/components/stepper/stepper"
import {
  attrs as partAttrs,
  partState,
  present,
  press,
} from "../src/foundation/kernel/part"

const steps = (
  instance: ReturnType<typeof stepper>,
  items: { value: string; disabled?: boolean; completed?: boolean }[]
) =>
  items.map((item) => ({
    item: instance.part("item", item),
    trigger: instance.part("trigger", { value: item.value }),
  }))

describe("stepper", () => {
  test("the list is a list of steps, horizontal by default", () => {
    const instance = stepper({ id: "s" })
    expect(partAttrs(instance.part("root"))["data-orientation"]).toBe(
      "horizontal"
    )
    expect(partAttrs(instance.part("list")).role).toBe("list")
    expect(partAttrs(instance.part("item", { value: "a" })).role).toBe(
      "listitem"
    )
  })

  test("before anything binds, steps before the current one are complete", () => {
    const instance = stepper({ id: "s", defaultValue: "b" })
    const [a, b, c] = steps(instance, [
      { value: "a" },
      { value: "b" },
      { value: "c" },
    ])
    expect(partAttrs(a!.item)["data-complete"]).toBe("")
    expect(partAttrs(b!.item)["data-current"]).toBe("")
    expect(partAttrs(c!.item)["data-upcoming"]).toBe("")
    expect(partAttrs(b!.trigger)).toMatchObject({
      "aria-current": "step",
      tabindex: "0",
      type: "button",
    })
    expect(partAttrs(a!.trigger)).toMatchObject({
      "aria-current": undefined,
      tabindex: "-1",
    })
  })

  test("with no value, the first step is current", () => {
    const instance = stepper({ id: "s" })
    const [a, b] = steps(instance, [{ value: "a" }, { value: "b" }])
    expect(partState(a!.item)).toMatchObject({ status: "current" })
    expect(partState(b!.item)).toMatchObject({ status: "upcoming" })
    expect(partAttrs(a!.trigger).tabindex).toBe("0")
  })

  test("a linear stepper reaches back, and forward one step", () => {
    const instance = stepper({ id: "s", defaultValue: "b" })
    const [a, , c, d] = steps(instance, [
      { value: "a" },
      { value: "b" },
      { value: "c" },
      { value: "d" },
    ])
    expect(partAttrs(a!.trigger)["aria-disabled"]).toBeUndefined()
    expect(partAttrs(c!.trigger)["aria-disabled"]).toBeUndefined()
    expect(partAttrs(d!.trigger)).toMatchObject({
      "aria-disabled": "true",
      "data-disabled": "",
    })
    expect(instance.api.setValue("d")).toBe(false)
    expect(instance.api.setValue("c")).toBe(true)
    expect(instance.api.getValue()).toBe("c")
  })

  test("steps marked completed let a linear stepper jump past them", () => {
    const instance = stepper({ id: "s", defaultValue: "a" })
    const [, b, c] = steps(instance, [
      { value: "a" },
      { value: "b", completed: true },
      { value: "c" },
    ])
    expect(partState(b!.item)).toMatchObject({ status: "complete" })
    expect(partState(c!.item)).toMatchObject({ disabled: false })
    expect(instance.api.setValue("c")).toBe(true)
  })

  test("a linear stepper passes over a disabled step", () => {
    const instance = stepper({ id: "s" })
    const [, , c] = steps(instance, [
      { value: "a" },
      { value: "b", disabled: true },
      { value: "c" },
    ])
    expect(partAttrs(c!.trigger)["aria-disabled"]).toBeUndefined()
    expect(instance.api.next()).toBe(true)
    expect(instance.api.getValue()).toBe("c")
  })

  test("setValue refuses a value that names no step, and the current one", () => {
    const onValueChange = vi.fn()
    const instance = stepper({ id: "s", onValueChange })
    steps(instance, [{ value: "a", disabled: true }, { value: "b" }])
    expect(instance.api.setValue("missing")).toBe(false)
    expect(instance.api.setValue(null)).toBe(true)
    expect(instance.api.getValue()).toBe("b")
    expect(instance.api.setValue("b")).toBe(false)
    expect(onValueChange).toHaveBeenCalledTimes(1)
  })

  test("pressing the first step while nothing is chosen changes nothing", () => {
    const onValueChange = vi.fn()
    const instance = stepper({ id: "s", onValueChange })
    const [a] = steps(instance, [{ value: "a" }, { value: "b" }])
    press(a!.trigger)?.()
    expect(onValueChange).not.toHaveBeenCalled()
  })

  test("a stepper that isn't linear reaches any enabled step", () => {
    const instance = stepper({ id: "s", linear: false })
    steps(instance, [
      { value: "a" },
      { value: "b" },
      { value: "c", disabled: true },
      { value: "d" },
    ])
    expect(instance.api.setValue("c")).toBe(false)
    expect(instance.api.setValue("d")).toBe(true)
  })

  test("next and previous skip disabled steps and stop at the ends", () => {
    const instance = stepper({ id: "s", linear: false })
    steps(instance, [
      { value: "a" },
      { value: "b", disabled: true },
      { value: "c" },
    ])
    const next = instance.part("next")
    const previous = instance.part("previous")
    expect(partAttrs(previous)["aria-disabled"]).toBe("true")
    expect(instance.api.previous()).toBe(false)
    expect(instance.api.next()).toBe(true)
    expect(instance.api.getValue()).toBe("c")
    expect(partAttrs(next)["aria-disabled"]).toBe("true")
    expect(partState(instance.part("root"))).toMatchObject({
      hasNext: false,
      hasPrevious: true,
    })
    expect(instance.api.next()).toBe(false)
    expect(instance.api.previous()).toBe(true)
    expect(instance.api.getValue()).toBe("a")
  })

  test("pressing next reports the press, and canceling keeps the step", () => {
    const onValueChange = vi.fn((value, details) => details.cancel())
    const instance = stepper({ id: "s", onValueChange })
    steps(instance, [{ value: "a" }, { value: "b" }])
    press(instance.part("next"))?.()
    expect(onValueChange).toHaveBeenCalledWith(
      "b",
      expect.objectContaining({ reason: "next-press" })
    )
    expect(instance.api.getValue()).toBe(null)
  })

  test("a controlled value only changes through options", () => {
    const onValueChange = vi.fn()
    const instance = stepper({ id: "s", value: "a", onValueChange })
    steps(instance, [{ value: "a" }, { value: "b" }])
    instance.api.next()
    expect(onValueChange).toHaveBeenCalledWith("b", expect.anything())
    expect(instance.api.getValue()).toBe("a")
    instance.setOptions({ id: "s", value: "b", onValueChange })
    expect(instance.api.getValue()).toBe("b")
  })

  test("only the current step's panel is in the page", () => {
    const instance = stepper({ id: "s", defaultValue: "b" })
    steps(instance, [{ value: "a" }, { value: "b" }])
    expect(present(instance.part("panel", { value: "a" }))).toBe(false)
    expect(present(instance.part("panel", { value: "b" }))).toBe(true)
  })

  test("a kept panel stays in the page, hidden, while its step isn't current", () => {
    const instance = stepper({ id: "s", defaultValue: "b" })
    steps(instance, [{ value: "a" }, { value: "b" }])
    const kept = instance.part("panel", { value: "a", keepMounted: true })
    expect(present(kept)).toBe(true)
    expect(partAttrs(kept).hidden).toBe("")
    expect(
      partAttrs(instance.part("panel", { value: "b" })).hidden
    ).toBeUndefined()
  })

  test("a trigger is named by its step's title and described by its description", () => {
    const instance = stepper({ id: "s" })
    const [a] = steps(instance, [{ value: "a" }])
    expect(partAttrs(a!.trigger)["aria-labelledby"]).toBe("s-title-a")
    expect(partAttrs(instance.part("title", { value: "a" })).id).toBe(
      "s-title-a"
    )
    expect(partAttrs(instance.part("separator", { value: "a" }))).toMatchObject(
      { "aria-hidden": "true" }
    )
  })
})
