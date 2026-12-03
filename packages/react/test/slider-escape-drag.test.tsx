// @vitest-environment jsdom
import * as React from "react"
import { act } from "react"
import { createRoot } from "react-dom/client"
import { afterEach, expect, test, vi } from "vitest"
import { Slider, SliderControl, SliderThumb, SliderTrack } from "../src/slider"

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

const pointer = (type: string, x: number) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: 10,
    buttons: type === "pointerup" ? 0 : 1,
  })
  return Object.assign(event, {
    pointerId: 1,
    isPrimary: true,
    pointerType: "mouse",
  })
}

test("Escape during a thumb drag puts the value back, commits nothing and stops there", async () => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 20 })
  )
  const onValueCommit = vi.fn()
  const onKeyDown = vi.fn()
  document.addEventListener("keydown", onKeyDown)
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() =>
    root.render(
      <Slider defaultValue={50} onValueCommit={onValueCommit}>
        <SliderControl>
          <SliderTrack>
            <SliderThumb aria-label="Volume" />
          </SliderTrack>
        </SliderControl>
      </Slider>
    )
  )
  const input = document.querySelector<HTMLInputElement>("input")!
  const thumb = input.closest("[data-slot='slider-thumb']")!
  act(() => void thumb.dispatchEvent(pointer("pointerdown", 50)))
  act(() => void document.dispatchEvent(pointer("pointermove", 70)))
  await act(() => new Promise((done) => requestAnimationFrame(done)))
  expect(input.value).toBe("70")
  act(
    () =>
      void document.activeElement!.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        })
      )
  )
  act(() => void document.dispatchEvent(pointer("pointerup", 70)))
  expect(input.value).toBe("50")
  expect(onValueCommit).not.toHaveBeenCalled()
  expect(onKeyDown).not.toHaveBeenCalled()
  document.removeEventListener("keydown", onKeyDown)
  act(() => root.unmount())
})

test("Escape during a controlled slider's drag commits nothing either", async () => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 20 })
  )
  const onValueCommit = vi.fn()
  function Volume() {
    const [value, setValue] = React.useState(50)
    return (
      <Slider
        value={value}
        onValueChange={setValue}
        onValueCommit={onValueCommit}
      >
        <SliderControl>
          <SliderTrack>
            <SliderThumb aria-label="Volume" />
          </SliderTrack>
        </SliderControl>
      </Slider>
    )
  }
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() => root.render(<Volume />))
  const input = document.querySelector<HTMLInputElement>("input")!
  const thumb = input.closest("[data-slot='slider-thumb']")!
  act(() => void thumb.dispatchEvent(pointer("pointerdown", 50)))
  act(() => void document.dispatchEvent(pointer("pointermove", 70)))
  await act(() => new Promise((done) => requestAnimationFrame(done)))
  expect(input.value).toBe("70")
  act(
    () =>
      void document.activeElement!.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        })
      )
  )
  act(() => void document.dispatchEvent(pointer("pointerup", 70)))
  expect(input.value).toBe("50")
  expect(onValueCommit).not.toHaveBeenCalled()
  act(() => root.unmount())
})

test("the release after Escape ends a thumb drag clicks nothing around the slider", async () => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 20 })
  )
  const onClick = vi.fn()
  const root = createRoot(
    document.body.appendChild(document.createElement("div"))
  )
  act(() =>
    root.render(
      <div onClick={onClick}>
        <Slider defaultValue={50}>
          <SliderControl>
            <SliderTrack>
              <SliderThumb aria-label="Volume" />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>
    )
  )
  const input = document.querySelector<HTMLInputElement>("input")!
  const thumb = input.closest("[data-slot='slider-thumb']")!
  act(() => void thumb.dispatchEvent(pointer("pointerdown", 50)))
  act(() => void document.dispatchEvent(pointer("pointermove", 70)))
  await act(() => new Promise((done) => requestAnimationFrame(done)))
  act(
    () =>
      void document.activeElement!.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
          cancelable: true,
        })
      )
  )
  act(() => {
    thumb.dispatchEvent(pointer("pointerup", 70))
    thumb.dispatchEvent(new MouseEvent("click", { bubbles: true }))
  })
  expect(onClick).not.toHaveBeenCalled()
  act(() => root.unmount())
})
