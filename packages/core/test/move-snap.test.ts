// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest"
import {
  createChange,
  createMove,
  definePrimitive,
  type MoveDraft,
  type MoveOptions,
  type MovePoint,
} from "../src/index"
import { bind } from "../src/foundation/kernel/part"

afterEach(() => {
  document.body.replaceChildren()
})

type BoardState = {
  positions: Record<string, MovePoint>
  moving: MoveDraft | null
}

const pointer = (type: string, x: number, y: number) =>
  new PointerEvent(type, {
    pointerId: 1,
    pointerType: "mouse",
    isPrimary: true,
    button: 0,
    buttons: type === "pointerup" ? 0 : 1,
    clientX: x,
    clientY: y,
    bubbles: true,
  })

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))

function board(
  options: Pick<MoveOptions<BoardState>, "snap" | "onDraftChange" | "step">
) {
  const primitive = definePrimitive({
    name: "snap-board",
    state: (): BoardState => ({
      positions: { a: { x: 0, y: 0 } },
      moving: null,
    }),
    live: ["moving"],
    api: (context) => {
      const change = createChange(context)
      return {
        move: createMove<BoardState>(context, {
          key: "positions",
          draft: "moving",
          set: (value, details) => change("positions", value, details),
          ...options,
        }),
      }
    },
    slots: (slot) => ({
      item: slot<{ value: string }>({
        props: { value: "string" },
        on: {
          pointerdown: (event, { el, api, key }) =>
            api.move.pointerdown(event, key, el!),
        },
      }),
    }),
  })
  const instance = primitive({ id: "board" })
  const el = document.createElement("div")
  document.body.append(el)
  bind(instance.part("item", { value: "a" }), el)
  return { instance, el }
}

test("a drag moves by the offset snap returns, and its draft carries the guides", async () => {
  const guide = { x1: 100, y1: 0, x2: 100, y2: 50 }
  const { instance, el } = board({
    snap: ({ dx, dy }) =>
      Math.abs(dx - 100) < 8 ? { dx: 100, dy, guides: [guide] } : { dx, dy },
  })
  el.dispatchEvent(pointer("pointerdown", 0, 0))
  document.dispatchEvent(pointer("pointermove", 95, 20))
  await frame()
  expect(instance.get().moving).toEqual({
    keys: ["a"],
    dx: 100,
    dy: 20,
    guides: [guide],
  })
  document.dispatchEvent(pointer("pointerup", 95, 20))
  expect(instance.get().positions.a).toEqual({ x: 100, y: 20 })
})

test("snap gets the pointer move, so a held key can turn it off", () => {
  const { instance, el } = board({
    snap: ({ dx, dy }, { event }) =>
      event.altKey ? { dx, dy } : { dx: Math.round(dx / 50) * 50, dy },
  })
  el.dispatchEvent(pointer("pointerdown", 0, 0))
  const move = pointer("pointermove", 95, 0)
  Object.defineProperty(move, "altKey", { value: true })
  document.dispatchEvent(move)
  document.dispatchEvent(pointer("pointerup", 95, 0))
  expect(instance.get().positions.a).toEqual({ x: 95, y: 0 })
})

test("onDraftChange hears a drag start, every step, then null before the drop commits", async () => {
  const heard: string[] = []
  const { instance, el } = board({
    onDraftChange: (draft) => {
      const at = instance.get().positions.a
      heard.push(draft ? `${draft.dx},${draft.dy}` : `end at ${at.x},${at.y}`)
    },
  })
  el.dispatchEvent(pointer("pointerdown", 0, 0))
  document.dispatchEvent(pointer("pointermove", 10, 0))
  await frame()
  document.dispatchEvent(pointer("pointermove", 30, 5))
  document.dispatchEvent(pointer("pointerup", 30, 5))
  expect(heard).toEqual(["0,0", "10,0", "30,5", "end at 0,0"])
  expect(instance.get().positions.a).toEqual({ x: 30, y: 5 })
})

test("onDraftChange hears null when Escape puts the items back", async () => {
  const onDraftChange = vi.fn()
  const { instance, el } = board({ onDraftChange })
  el.dispatchEvent(pointer("pointerdown", 0, 0))
  document.dispatchEvent(pointer("pointermove", 40, 0))
  await frame()
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
  )
  expect(onDraftChange).toHaveBeenLastCalledWith(null, {
    event: expect.any(Event),
  })
  expect(instance.get().positions.a).toEqual({ x: 0, y: 0 })
})
