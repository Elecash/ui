import * as React from "react"
import {
  createArea,
  createChange,
  css,
  definePrimitive,
  type AreaValue,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider"

type Preset = { name: string; hue: number; tone: AreaValue }

const presets: Record<string, Preset> = {
  coral: { name: "Coral", hue: 8, tone: { x: 64, y: 96 } },
  marigold: { name: "Marigold", hue: 40, tone: { x: 86, y: 98 } },
  fern: { name: "Fern", hue: 132, tone: { x: 52, y: 62 } },
  lagoon: { name: "Lagoon", hue: 188, tone: { x: 78, y: 72 } },
  iris: { name: "Iris", hue: 252, tone: { x: 56, y: 88 } },
}

function toHex(hue: number, { x, y }: AreaValue) {
  const saturation = x / 100
  const brightness = y / 100
  const channel = (n: number) => {
    const k = (n + hue / 60) % 6
    const value =
      brightness - brightness * saturation * Math.max(0, Math.min(k, 4 - k, 1))
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0")
  }
  return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase()
}

type ShadeState = { hue: number; tone: AreaValue }

type ShadeOptions = { hue: number; onHueChange?: (hue: number) => void }

const shade = definePrimitive({
  name: "shade",
  options: { hue: "value", onHueChange: "callback" },
  state: (options: ShadeOptions): ShadeState => ({
    hue: options.hue,
    tone: presets.coral.tone,
  }),
  sync: (options) => ({ hue: options.hue }),
  api: (context) => {
    const change = createChange(context)
    const area = createArea<ShadeState>(context, {
      value: (state) => state.tone,
      set: (value, details) => change("tone", value, details),
      x: () => ({ min: 0, max: 100, step: 1, label: "Saturation" }),
      y: () => ({ min: 0, max: 100, step: 1, label: "Brightness" }),
      valueText: ({ x, y }) => `Saturation ${x}%, brightness ${y}%`,
    })
    return {
      area,
      pick(key: string) {
        const preset = presets[key]
        context.options().onHueChange?.(preset.hue)
        area.set(preset.tone)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { hex: string }>({
      state: (state) => ({ hex: toHex(state.hue, state.tone) }),
      attrs: (state) => ({
        style: css({
          "--shade-hue": String(state.hue),
          "--shade-color": toHex(state.hue, state.tone),
        }),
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
    preset: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "aria-label": presets[key].name,
        "aria-pressed": String(
          toHex(state.hue, state.tone) ===
            toHex(presets[key].hue, presets[key].tone)
        ),
        style: css({
          background: toHex(presets[key].hue, presets[key].tone),
        }),
      }),
      press: ({ api, key }) => api.pick(key),
    }),
  }),
})

const parts = createParts(shade, {
  root: "div",
  pad: "div",
  thumb: "div",
  preset: "button",
})

const Shade = parts.Root

const ShadePad = parts.Pad

const ShadeThumb = parts.Thumb

const ShadePreset = parts.Preset

function Example() {
  const [hue, setHue] = React.useState(presets.coral.hue)
  return (
    <Shade hue={hue} onHueChange={setHue}>
      {({ hex }) => (
        <>
          <ShadePad>
            <ShadeThumb aria-label="Saturation and brightness" />
          </ShadePad>
          <Slider
            value={hue}
            min={0}
            max={359}
            onValueChange={(next) => setHue(next as number)}
          >
            <SliderControl>
              <SliderTrack>
                <SliderThumb aria-label="Hue" />
              </SliderTrack>
            </SliderControl>
          </Slider>
          <div data-slot="shade-footer">
            <span data-slot="shade-value">
              <span data-slot="swatch" aria-hidden="true" />
              {hex}
            </span>
            <div data-slot="shade-presets" role="group" aria-label="Presets">
              {Object.keys(presets).map((key) => (
                <ShadePreset key={key} value={key} />
              ))}
            </div>
          </div>
        </>
      )}
    </Shade>
  )
}

export { Example }
