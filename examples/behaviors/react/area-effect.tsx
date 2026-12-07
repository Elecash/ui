import * as React from "react"
import {
  createArea,
  createChange,
  css,
  definePrimitive,
  type AreaValue,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"

const rest: AreaValue = { x: 70, y: 20 }

const gridLines = [100, 1000, 10000]

const hertzAt = (position: number) => 20 * 1000 ** (position / 100)

const positionOf = (hertz: number) => (Math.log10(hertz / 20) / 3) * 100

function formatHertz(position: number) {
  const hertz = hertzAt(position)
  if (hertz < 1000) {
    return `${Math.round(hertz)} Hz`
  }
  return `${(hertz / 1000).toFixed(hertz < 10000 ? 1 : 0)} kHz`
}

function responseOf({ x, y }: AreaValue) {
  const cutoff = hertzAt(x)
  const q = 0.7 + (y / 100) * 7
  const points = Array.from({ length: 81 }, (_, index) => {
    const ratio = hertzAt(index * 1.25) / cutoff
    const gain = 1 / Math.hypot(1 - ratio * ratio, ratio / q)
    const decibels = Math.min(20, Math.max(-40, 20 * Math.log10(gain)))
    return `${index * 1.25} ${(5 + ((20 - decibels) / 50) * 95).toFixed(2)}`
  })
  return `M${points.join("L")}`
}

type SynthState = { filter: AreaValue; hold: boolean; bypass: boolean }

type SynthOptions = { hold?: boolean; bypass?: boolean }

const synth = definePrimitive({
  name: "synth",
  options: { hold: "boolean", bypass: "boolean" },
  state: (options: SynthOptions): SynthState => ({
    filter: rest,
    hold: !!options.hold,
    bypass: !!options.bypass,
  }),
  sync: (options) => ({ hold: !!options.hold, bypass: !!options.bypass }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const area = createArea<SynthState>(context, {
      value: (state) => state.filter,
      set: (value, details) => change("filter", value, details),
      x: () => ({ min: 0, max: 100, step: 1, label: "Cutoff" }),
      y: () => ({ min: 0, max: 100, step: 1, label: "Resonance" }),
      valueText: ({ x, y }) => `Cutoff ${formatHertz(x)}, resonance ${y}%`,
      onCommit: (_value, { reason }) => {
        if (reason !== "step-key" && !store.get().hold) {
          area.set(rest)
        }
      },
      disabled: () => store.get().bypass,
    })
    return { area }
  },
  slots: (slot) => ({
    root: slot<object, { curve: string; readout: string }>({
      state: (state) => ({
        curve: responseOf(state.filter),
        readout: `${formatHertz(state.filter.x)} · ${state.filter.y}%`,
      }),
    }),
    pad: slot({
      attrs: () => ({
        style: css({
          position: "relative",
          "touch-action": "none",
          "user-select": "none",
        }),
      }),
      on: {
        pointerdown: (event, { el, api }) => api.area.pointerdown(event, el!),
      },
    }),
    thumb: slot({
      attrs: (state, { api }) => ({
        ...api.area.thumbAttrs(state),
        style: api.area.thumbStyle(state),
      }),
      on: { keydown: (event, { api }) => api.area.keydown(event) },
    }),
  }),
})

const parts = createParts(synth, { root: "div", pad: "div", thumb: "div" })

const Synth = parts.Root

const SynthPad = parts.Pad

const SynthThumb = parts.Thumb

function Example() {
  const [hold, setHold] = React.useState(false)
  const [bypass, setBypass] = React.useState(false)
  return (
    <Synth hold={hold} bypass={bypass}>
      {({ curve, readout }) => (
        <>
          <div data-slot="controls">
            <label data-slot="label">
              Hold
              <Switch checked={hold} onCheckedChange={setHold}>
                <SwitchThumb />
              </Switch>
            </label>
            <label data-slot="label">
              Bypass
              <Switch checked={bypass} onCheckedChange={setBypass}>
                <SwitchThumb />
              </Switch>
            </label>
          </div>
          <SynthPad>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {gridLines.map((hertz) => (
                <line
                  key={hertz}
                  x1={positionOf(hertz)}
                  x2={positionOf(hertz)}
                  y1="0"
                  y2="100"
                />
              ))}
              <path d={`${curve}L100 100L0 100Z`} />
              <path d={curve} />
            </svg>
            <span data-slot="synth-readout" aria-hidden="true">
              {readout}
            </span>
            <span data-slot="synth-axis" data-axis="y" aria-hidden="true">
              Resonance
            </span>
            <span data-slot="synth-axis" data-axis="x" aria-hidden="true">
              Cutoff
            </span>
            <SynthThumb aria-label="Filter" />
          </SynthPad>
        </>
      )}
    </Synth>
  )
}

export { Example }
