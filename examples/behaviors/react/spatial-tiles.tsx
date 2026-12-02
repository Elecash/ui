import * as React from "react"
import {
  createRovingFocus,
  definePrimitive,
  nearestInDirection,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  CoffeeIcon,
  FanIcon,
  LampIcon,
  LightbulbIcon,
  LockIcon,
  SpeakerIcon,
  ThermometerIcon,
  type LucideIcon,
} from "lucide-react"

const devices: Record<
  string,
  { name: string; icon: LucideIcon; on: string; off: string; size?: string }
> = {
  thermostat: {
    name: "Thermostat",
    icon: ThermometerIcon,
    on: "Heating to 21°",
    off: "Off",
    size: "large",
  },
  fan: {
    name: "Bedroom Fan",
    icon: FanIcon,
    on: "Low",
    off: "Off",
    size: "tall",
  },
  door: { name: "Front Door", icon: LockIcon, on: "Locked", off: "Unlocked" },
  kitchen: { name: "Kitchen", icon: LightbulbIcon, on: "On", off: "Off" },
  living: {
    name: "Living Room",
    icon: LampIcon,
    on: "On, 80%",
    off: "Off",
    size: "wide",
  },
  coffee: { name: "Coffee", icon: CoffeeIcon, on: "Brewing", off: "Off" },
  speaker: { name: "Speaker", icon: SpeakerIcon, on: "Playing", off: "Paused" },
}

const directions: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
}

const gap = (start: number, end: number, from: number, to: number) =>
  from >= end ? from - end : to <= start ? to - start : 0

type SmartHomeState = { focused: string | null; on: string[] }

const smartHome = definePrimitive({
  name: "smarthome",
  state: (): SmartHomeState => ({
    focused: null,
    on: ["thermostat", "door", "coffee"],
  }),
  api: (context) => {
    const { store } = context
    return {
      roving: createRovingFocus<SmartHomeState, { value: string }>(context, {
        slot: "tile",
        key: "focused",
        move: (event, { from, items }) => {
          if (event.ctrlKey || event.metaKey) {
            return undefined
          }
          if (event.key === "Home" || event.key === "End") {
            return items.at(event.key === "Home" ? 0 : -1)?.key
          }
          const direction = directions[event.key]
          if (!direction) {
            return undefined
          }
          const box = from.el.getBoundingClientRect()
          const tiles = items.map(({ key, el }) => {
            const tile = el.getBoundingClientRect()
            const x = gap(box.left, box.right, tile.left, tile.right)
            const y = gap(box.top, box.bottom, tile.top, tile.bottom)
            return { key, rect: { left: x, right: x, top: y, bottom: y } }
          })
          const here = { left: 0, right: 0, top: 0, bottom: 0 }
          return nearestInDirection(here, tiles, direction) ?? from.key
        },
      }),
      toggle(key: string) {
        const { on } = store.get()
        store.set({
          on: on.includes(key)
            ? on.filter((other) => other !== key)
            : [...on, key],
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot({ attrs: () => ({ role: "group" }) }),
    tile: slot<{ value: string }, { on: boolean }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        type: "button",
        "aria-pressed": String(state.on.includes(part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      state: (state, { key }) => ({ on: state.on.includes(key) }),
      press: ({ api, key }) => api.toggle(key),
      on: { keydown: (event, { el, api }) => api.roving.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(smartHome, { root: "div", tile: "button" })

const SmartHome = parts.Root

const SmartHomeTile = parts.Tile

function Example() {
  return (
    <SmartHome aria-label="Home controls">
      <div data-slot="smarthome-grid">
        {Object.entries(devices).map(([key, device]) => (
          <SmartHomeTile key={key} value={key} data-size={device.size}>
            {({ on }) => (
              <>
                <device.icon aria-hidden="true" />
                {device.name}
                <span data-slot="hint">{on ? device.on : device.off}</span>
              </>
            )}
          </SmartHomeTile>
        ))}
      </div>
    </SmartHome>
  )
}

export { Example }
