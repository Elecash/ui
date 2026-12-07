import * as React from "react"
import { announce, bindDrag, css, definePrimitive, live } from "@ui-sdk/core"
import { sectorOf } from "@ui-sdk/core/gesture"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import {
  ImageIcon,
  LinkIcon,
  MessageCircleIcon,
  SquareIcon,
  StickyNoteIcon,
  TypeIcon,
  type LucideIcon,
} from "lucide-react"

const actions: Record<string, { name: string; icon: LucideIcon }> = {
  note: { name: "Note", icon: StickyNoteIcon },
  text: { name: "Text", icon: TypeIcon },
  shape: { name: "Shape", icon: SquareIcon },
  image: { name: "Image", icon: ImageIcon },
  link: { name: "Link", icon: LinkIcon },
  comment: { name: "Comment", icon: MessageCircleIcon },
}

const keys = Object.keys(actions)

const radius = 72

const reach = 100

const deadZone = 24

const pointAt = (turn: number, distance: number) =>
  [
    Math.sin(turn * 2 * Math.PI) * distance,
    -Math.cos(turn * 2 * Math.PI) * distance,
  ].map((value) => Math.round(value * 10) / 10)

const wedges = keys.map((_key, index) => {
  const from = (index - 0.5) / keys.length
  const to = (index + 0.5) / keys.length
  const [ax, ay] = pointAt(from, deadZone)
  const [bx, by] = pointAt(from, reach)
  const [cx, cy] = pointAt(to, reach)
  const [dx, dy] = pointAt(to, deadZone)
  return `M${ax} ${ay}L${bx} ${by}A${reach} ${reach} 0 0 1 ${cx} ${cy}L${dx} ${dy}A${deadZone} ${deadZone} 0 0 0 ${ax} ${ay}Z`
})

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max))

type Placed = { id: number; action: string; x: number; y: number }

type MoodboardState = {
  menu: { x: number; y: number } | null
  pointing: number
  stroke: { dx: number; dy: number } | null
  placed: Placed[]
}

const moodboard = definePrimitive({
  name: "moodboard",
  state: (): MoodboardState => ({
    menu: null,
    pointing: -1,
    stroke: null,
    placed: [
      { id: 1, action: "note", x: 0.26, y: 0.3 },
      { id: 2, action: "image", x: 0.72, y: 0.62 },
    ],
  }),
  live: ["stroke"],
  api: (context) => {
    const { store } = context
    let stop: (() => void) | undefined
    let count = 2
    context.onDestroy(() => stop?.())

    function open(x: number, y: number) {
      const canvas = context.element("canvas")!
      store.set({
        menu: {
          x: clamp(x, reach, canvas.clientWidth - reach),
          y: clamp(y, reach, canvas.clientHeight - reach),
        },
        pointing: -1,
        stroke: null,
      })
    }

    function close() {
      store.set({ menu: null, pointing: -1, stroke: null })
    }

    function focusAction(index: number) {
      context.element("action", keys[index])?.focus()
    }

    function add(index: number) {
      const menu = store.get().menu!
      const canvas = context.element("canvas")!
      const action = keys[index]
      count += 1
      canvas.focus()
      store.set({
        placed: [
          ...store.get().placed,
          {
            id: count,
            action,
            x: menu.x / canvas.clientWidth,
            y: menu.y / canvas.clientHeight,
          },
        ].slice(-8),
      })
      close()
      announce(`${actions[action].name} added.`)
    }

    return {
      add,
      close,
      clear: () => store.set({ placed: [] }),
      point: (index: number) => store.set({ pointing: index }),
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0) {
          return
        }
        const rect = el.getBoundingClientRect()
        open(event.clientX - rect.left, event.clientY - rect.top)
        stop = bindDrag(el, event, {
          cancelOnEscape: true,
          onMove: ({ x, y }) => {
            const dx = x - event.clientX
            const dy = y - event.clientY
            store.set({
              stroke: { dx, dy },
              pointing: sectorOf(dx, dy, keys.length, { deadZone }),
            })
          },
          onEnd: (_end, canceled) => {
            stop = undefined
            const { pointing } = store.get()
            if (canceled) {
              close()
            } else if (pointing !== -1) {
              add(pointing)
            } else {
              store.set({ stroke: null })
            }
          },
        })
      },
      canvasKeydown(event: KeyboardEvent, el: HTMLElement) {
        const isOpening =
          ["Enter", " ", "ContextMenu"].includes(event.key) ||
          (event.key === "F10" && event.shiftKey)
        if (event.key === "Escape" && store.get().menu) {
          event.preventDefault()
          close()
        } else if (
          isOpening ||
          (event.key.startsWith("Arrow") && store.get().menu)
        ) {
          event.preventDefault()
          if (isOpening) {
            open(el.clientWidth / 2, el.clientHeight / 2)
            requestAnimationFrame(() => focusAction(0))
          } else {
            focusAction(0)
          }
        }
      },
      actionKeydown(event: KeyboardEvent, key: string) {
        const index = keys.indexOf(key)
        const next = {
          ArrowRight: index + 1,
          ArrowDown: index + 1,
          ArrowLeft: index - 1,
          ArrowUp: index - 1,
          Home: 0,
          End: keys.length - 1,
        }[event.key]
        if (event.key === "Escape") {
          event.preventDefault()
          close()
          context.element("canvas")?.focus()
        } else if (next !== undefined) {
          event.preventDefault()
          focusAction((next + keys.length) % keys.length)
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { placed: Placed[]; pointing: number; isOpen: boolean }>(
      {
        state: (state) => ({
          placed: state.placed,
          pointing: state.pointing,
          isOpen: state.menu !== null,
        }),
        on: {
          focusout: (event, { el, api }) =>
            !el!.contains(event.relatedTarget as Node | null) && api.close(),
        },
      }
    ),
    canvas: slot({
      attrs: (state) => ({
        role: "button",
        tabindex: "0",
        "aria-haspopup": "menu",
        "aria-expanded": String(state.menu !== null),
        style: css({ "touch-action": "none" }),
      }),
      on: {
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
        keydown: (event, { el, api }) => api.canvasKeydown(event, el!),
      },
    }),
    menu: slot({
      attrs: (state) => ({
        role: "menu",
        hidden: state.menu ? undefined : "",
        style: state.menu
          ? css({ left: `${state.menu.x}px`, top: `${state.menu.y}px` })
          : undefined,
      }),
    }),
    stroke: slot({
      attrs: () => ({ "aria-hidden": "true" }),
      live: live<MoodboardState, any, object>((state) => ({
        hidden: state.stroke ? undefined : "",
        style: state.stroke
          ? css({
              width: `${Math.min(Math.hypot(state.stroke.dx, state.stroke.dy), reach)}px`,
              rotate: `${Math.atan2(state.stroke.dy, state.stroke.dx)}rad`,
            })
          : undefined,
      })),
    }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => {
        const [x, y] = pointAt(keys.indexOf(key) / keys.length, radius)
        return {
          type: "button",
          role: "menuitem",
          tabindex: "-1",
          "data-pointing":
            state.pointing === keys.indexOf(key) ? "" : undefined,
          style: css({ translate: `${x}px ${y}px` }),
        }
      },
      on: {
        focus: (_event, { api, key }) => api.point(keys.indexOf(key)),
        pointerenter: (_event, { api, key }) => api.point(keys.indexOf(key)),
        keydown: (event, { api, key }) => api.actionKeydown(event, key),
      },
      press: ({ api, key }) => api.add(keys.indexOf(key)),
    }),
    clear: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.clear(),
    }),
  }),
})

const parts = createParts(moodboard, {
  root: "div",
  canvas: "div",
  menu: "div",
  stroke: "div",
  action: "button",
  clear: "button",
})

const Moodboard = parts.Root

const MoodboardCanvas = parts.Canvas

const MoodboardMenu = parts.Menu

const MoodboardStroke = parts.Stroke

const MoodboardAction = parts.Action

const MoodboardClear = parts.Clear

function Example() {
  return (
    <Moodboard>
      {({ placed, pointing, isOpen }) => (
        <>
          <div data-slot="controls">
            <MoodboardClear render={<Button data-size="sm" />}>
              Clear Board
            </MoodboardClear>
          </div>
          <div data-slot="moodboard-frame">
            <MoodboardCanvas aria-label="Add to board">
              {isOpen ? null : <p>Press and drag toward what to add</p>}
            </MoodboardCanvas>
            <ul aria-label="On the board">
              {placed.map((item) => {
                const { name, icon: Icon } = actions[item.action]
                return (
                  <li
                    key={item.id}
                    data-variant={item.action}
                    style={{
                      left: `${item.x * 100}%`,
                      top: `${item.y * 100}%`,
                    }}
                  >
                    <Icon aria-hidden="true" />
                    {name}
                  </li>
                )
              })}
            </ul>
            <MoodboardMenu aria-label="Add">
              <svg
                viewBox={`${-reach} ${-reach} ${reach * 2} ${reach * 2}`}
                aria-hidden="true"
              >
                <circle r={reach} />
                {wedges.map((wedge, index) => (
                  <path
                    key={keys[index]}
                    d={wedge}
                    data-pointing={pointing === index ? "" : undefined}
                  />
                ))}
              </svg>
              <MoodboardStroke />
              <span aria-hidden="true">
                {pointing === -1 ? null : actions[keys[pointing]].name}
              </span>
              {keys.map((key) => {
                const { name, icon: Icon } = actions[key]
                return (
                  <MoodboardAction key={key} value={key} aria-label={name}>
                    <Icon aria-hidden="true" />
                  </MoodboardAction>
                )
              })}
            </MoodboardMenu>
          </div>
        </>
      )}
    </Moodboard>
  )
}

export { Example }
