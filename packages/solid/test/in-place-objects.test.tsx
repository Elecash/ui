// A Solid store's setter changes an object in place, like
// `setState((draft) => { draft.crop.x = 0.3 })`, so a component given that
// object follows.
import { imageCropper } from "@ui-sdk/core/image-cropper"
import { render } from "@solidjs/web"
import { createStore, flush } from "solid-js"
import { afterEach, expect, test } from "vitest"
import { ImageCropper } from "../src/image-cropper"
import { usePrimitive } from "../src/use-primitive"

let dispose: (() => void) | undefined
afterEach(() => {
  dispose?.()
  dispose = undefined
  document.body.replaceChildren()
})

test("a crop changed in place reaches the cropper", () => {
  const [state, setState] = createStore({
    crop: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 },
  })
  let shown = () => state.crop.x
  dispose = render(
    () => {
      const { instance } = usePrimitive(imageCropper, () => ({
        src: "a.png",
        crop: state.crop,
      }))
      shown = () => instance.get().crop.x
      return <div />
    },
    document.body.appendChild(document.createElement("div"))
  )
  flush()
  expect(shown()).toBe(0.1)

  setState((draft) => {
    draft.crop.x = 0.3
  })
  flush()
  expect(shown()).toBe(0.3)
})

test("a part's state shows a crop changed in place", () => {
  const [state, setState] = createStore({
    crop: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 },
  })
  dispose = render(
    () => (
      <ImageCropper
        src="a.png"
        crop={state.crop}
        class={(cropper) => `x-${cropper.crop.x}`}
      />
    ),
    document.body.appendChild(document.createElement("div"))
  )
  flush()
  const root = document.querySelector('[data-slot="image-cropper"]')!
  expect(root.className).toBe("x-0.1")

  setState((draft) => {
    draft.crop.x = 0.3
  })
  flush()
  expect(root.className).toBe("x-0.3")
})

test("a field swapped for another with the same value reaches the cropper", () => {
  const [state, setState] = createStore<{ crop: Record<string, number> }>({
    crop: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 },
  })
  let height = () => state.crop.height as number | undefined
  dispose = render(
    () => {
      const { instance } = usePrimitive(imageCropper, () => ({
        src: "a.png",
        crop: state.crop as never,
      }))
      height = () => instance.get().crop.height
      return <div />
    },
    document.body.appendChild(document.createElement("div"))
  )
  flush()
  expect(height()).toBe(0.5)

  setState((draft) => {
    delete draft.crop.height
    draft.crop.depth = 0.5
  })
  flush()
  expect(height()).toBeUndefined()
})
