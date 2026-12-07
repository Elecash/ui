import * as React from "react"
import {
  createLocalStorage,
  createPreference,
  definePrimitive,
} from "@ui-sdk/core"
import { Preferences } from "@ui-sdk/react/preferences"
import { createParts } from "@ui-sdk/react/primitive"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import { AArrowDownIcon, AArrowUpIcon } from "lucide-react"

const sizes = {
  small: "Small",
  medium: "Medium",
  large: "Large",
  "x-large": "Extra large",
}

const faces = {
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
}

const textSize = createPreference({
  values: ["small", "medium", "large", "x-large"],
  defaultValue: "medium",
  attribute: "data-reader-size",
  storage: createLocalStorage("ui-sdk-reader-size"),
})

const typeface = createPreference({
  values: ["sans", "serif", "mono"],
  defaultValue: "serif",
  attribute: "data-reader-face",
  storage: createLocalStorage("ui-sdk-reader-face"),
})

type Size = keyof typeof sizes

type Face = keyof typeof faces

type ReaderState = {
  size: { value: Size }
  face: { value: Face }
}

const reader = definePrimitive({
  name: "reader",
  state: (): ReaderState => ({
    size: textSize.initialState,
    face: typeface.initialState,
  }),
  api: (context) => ({
    step(by: number, event?: Event) {
      const { values } = textSize
      const index = values.indexOf(context.store.get().size.value)
      const next = values[index + by]
      if (next) {
        textSize.set(next, {
          reason: by > 0 ? "increment-press" : "decrement-press",
          event,
        })
      }
    },
  }),
  slots: (slot) => ({
    root: slot<object, { size: Size; face: Face }>({
      state: (state) => ({ size: state.size.value, face: state.face.value }),
      bind: (_el, part) => {
        const stops = [
          textSize.follow(part.store, "size"),
          typeface.follow(part.store, "face"),
        ]
        return () => stops.forEach((stop) => stop())
      },
    }),
    smaller: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled":
          state.size.value === textSize.values[0] ? "true" : undefined,
      }),
      press: ({ api }, event) => api.step(-1, event),
    }),
    larger: slot({
      attrs: (state) => ({
        type: "button",
        "aria-disabled":
          state.size.value === textSize.values.at(-1) ? "true" : undefined,
      }),
      press: ({ api }, event) => api.step(1, event),
    }),
  }),
})

const parts = createParts(reader, {
  root: "div",
  smaller: "button",
  larger: "button",
})

const Reader = parts.Root

const ReaderSmaller = parts.Smaller

const ReaderLarger = parts.Larger

function Example() {
  return (
    <Preferences preferences={[textSize, typeface]}>
      <Reader>
        {({ size, face }) => (
          <>
            <div data-slot="controls">
              <div role="group" aria-label="Text size" data-slot="reader-size">
                <ReaderSmaller aria-label="Smaller Text">
                  <AArrowDownIcon aria-hidden="true" />
                </ReaderSmaller>
                <span aria-live="polite">{sizes[size]}</span>
                <ReaderLarger aria-label="Larger Text">
                  <AArrowUpIcon aria-hidden="true" />
                </ReaderLarger>
              </div>
              <SegmentedControl
                aria-label="Typeface"
                value={face}
                onValueChange={(next, details) => {
                  if (next) {
                    typeface.set(next, details)
                  }
                }}
              >
                <SegmentedControlIndicator />
                {Object.entries(faces).map(([value, label]) => (
                  <SegmentedControlItem key={value} value={value}>
                    {label}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
            <article data-slot="reader-article">
              <h3>A Slow Morning at the Market</h3>
              <span data-slot="hint">By Nora · 4 min read</span>
              <p>
                The first stalls open before the sun clears the rooftops. Crates
                of pears and late plums go up on folding tables, and someone is
                always arguing, kindly, about the price of eggs.
              </p>
              <p>
                By eight the bakery line wraps around the fountain. Nobody seems
                to mind the wait. It is the best place to hear what happened in
                town this week, and the bread is still warm.
              </p>
            </article>
          </>
        )}
      </Reader>
    </Preferences>
  )
}

export {
  Example,
  Reader,
  reader,
  ReaderLarger,
  ReaderSmaller,
  type ReaderState,
  textSize,
  typeface,
}
