// @vitest-environment jsdom
import { expect, test } from "vitest"
import {
  createChange,
  createResize,
  definePrimitive,
  type ResizeBox,
  type ResizeDraft,
  type ResizeHandle,
  type ResizeOptions,
} from "../src/index"

type TrackState = {
  boxes: Record<string, ResizeBox>
  draft: ResizeDraft | null
}

function track(options: Pick<ResizeOptions<TrackState>, "max"> = {}) {
  const primitive = definePrimitive({
    name: "resize-keys-track",
    state: (): TrackState => ({
      boxes: { lane: { x: 0, y: 100, width: 300, height: 80 } },
      draft: null,
    }),
    live: ["draft"],
    api: (context) => {
      const change = createChange(context)
      return {
        resize: createResize<TrackState>(context, {
          boxes: (state) => state.boxes,
          draft: "draft",
          set: (value, details) => change("boxes", value, details),
          min: () => ({ width: 100, height: 40 }),
          ...options,
        }),
      }
    },
    slots: () => ({}),
  })
  const instance = primitive({ id: "board" })
  const press = (key: string, handle: ResizeHandle = "s") => {
    const event = new KeyboardEvent("keydown", { key, cancelable: true })
    const handled = instance.api.resize.keydown(event, "lane", handle)
    return { handled, prevented: event.defaultPrevented }
  }
  return { press, lane: () => instance.get().boxes.lane }
}

const max = () => ({ width: 600, height: 200 })

test("Home and End take an edge handle's box to its smallest and largest", () => {
  const { press, lane } = track({ max })
  expect(press("Home")).toEqual({ handled: true, prevented: true })
  expect(lane()).toEqual({ x: 0, y: 100, width: 300, height: 40 })
  press("End")
  expect(lane()).toEqual({ x: 0, y: 100, width: 300, height: 200 })
})

test("Home and End keep the opposite edge in place for a north or west handle", () => {
  const { press, lane } = track({ max })
  press("End", "n")
  expect(lane()).toEqual({ x: 0, y: -20, width: 300, height: 200 })
  press("Home", "w")
  expect(lane()).toEqual({ x: 200, y: -20, width: 100, height: 200 })
})

test("Page Up and Page Down move an edge handle by a large step", () => {
  const { press, lane } = track({ max })
  press("PageUp", "e")
  expect(lane().width).toBe(310)
  press("PageDown", "e")
  press("PageDown", "e")
  expect(lane().width).toBe(290)
  press("PageUp", "n")
  expect(lane()).toEqual({ x: 0, y: 90, width: 290, height: 90 })
  press("PageDown", "s")
  expect(lane()).toEqual({ x: 0, y: 90, width: 290, height: 100 })
})

test("End leaves the key alone with no largest size to reach", () => {
  const { press, lane } = track()
  expect(press("End")).toEqual({ handled: false, prevented: false })
  expect(lane().height).toBe(80)
})

test("a corner or the whole box takes none of these keys", () => {
  const { press } = track({ max })
  expect(press("Home", "se").handled).toBe(false)
  expect(press("PageUp", "move").handled).toBe(false)
})
