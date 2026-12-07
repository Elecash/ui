import * as React from "react"
import { createArea, createChange, css, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const crops = [
  { name: "Banner", aspect: 3 },
  { name: "Square", aspect: 1 },
  { name: "Story", aspect: 9 / 16 },
]

type FocalPoint = { left: number; top: number }

function cropOf(aspect: number, { left, top }: FocalPoint) {
  const width = Math.min(300, 200 * aspect)
  const height = width / aspect
  const x = Math.min(300 - width, Math.max(0, left * 3 - width / 2))
  const y = Math.min(200 - height, Math.max(0, top * 2 - height / 2))
  return `${x} ${y} ${width} ${height}`
}

type FocalState = { point: FocalPoint }

const focal = definePrimitive({
  name: "focal",
  state: (): FocalState => ({ point: { left: 72, top: 34 } }),
  api: (context) => {
    const change = createChange(context)
    return {
      area: createArea<FocalState>(context, {
        value: (state) => ({ x: state.point.left, y: 100 - state.point.top }),
        set: (value, details) =>
          change("point", { left: value.x, top: 100 - value.y }, details),
        x: () => ({ min: 0, max: 100, step: 1 }),
        y: () => ({ min: 0, max: 100, step: 1 }),
        valueText: ({ x, y }) =>
          `${x}% from the left, ${100 - y}% from the top`,
      }),
    }
  },
  slots: (slot) => ({
    root: slot<object, { point: FocalPoint }>({
      state: (state) => ({ point: state.point }),
    }),
    photo: slot({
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

const parts = createParts(focal, { root: "div", photo: "div", thumb: "div" })

const Focal = parts.Root

const FocalPhoto = parts.Photo

const FocalThumb = parts.Thumb

function Photo(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 300 200" {...props}>
      <rect width="300" height="200" fill="#bfe0f2" />
      <circle cx="58" cy="46" r="16" fill="#fff6d8" />
      <path
        d="M0 128c40-22 80-30 126-18s92 8 128-10 38-8 46-4v104H0z"
        fill="#a7cfa9"
      />
      <path d="M0 152c48-14 96-16 150-6s104 6 150-12v66H0z" fill="#6fa77c" />
      <path d="M0 176c70-10 150-8 300-2v26H0z" fill="#4f8a5f" />
      <path d="M38 150l10-26 10 26z" fill="#3e7350" />
      <path d="M54 154l8-20 8 20z" fill="#3e7350" />
      <rect x="47" y="150" width="2" height="5" fill="#6b4a35" />
      <path d="M197 78l6 22h24l6-22z" fill="none" stroke="#6b4a35" />
      <path
        d="M215 30c-17 0-28 13-28 28 0 14 10 22 16 30h24c6-8 16-16 16-30 0-15-11-28-28-28z"
        fill="#e8634a"
      />
      <path
        d="M215 30c-7 0-11 13-11 28 0 14 4 22 6 30h10c2-8 6-16 6-30 0-15-4-28-11-28z"
        fill="#f4c04e"
      />
      <rect x="209" y="98" width="12" height="9" fill="#8a5a3c" />
      <path d="M250 52c6-3 12-3 18 0" fill="none" stroke="#fff" />
      <path d="M262 44c4-2 8-2 12 0" fill="none" stroke="#fff" />
    </svg>
  )
}

function Example() {
  return (
    <div data-slot="focal-frame">
      <Focal>
        {({ point }) => (
          <>
            <FocalPhoto>
              <Photo
                role="img"
                aria-label="A hot air balloon over green hills"
              />
              <FocalThumb aria-label="Focal point" />
            </FocalPhoto>
            <div data-slot="focal-crops">
              {crops.map((crop) => (
                <div key={crop.name} data-slot="focal-crop">
                  <Photo
                    viewBox={cropOf(crop.aspect, point)}
                    role="img"
                    aria-label={`${crop.name} crop`}
                  />
                  <span data-slot="badge" aria-hidden="true">
                    {crop.name}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </Focal>
    </div>
  )
}

export { Example }
