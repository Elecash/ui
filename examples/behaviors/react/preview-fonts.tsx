import * as React from "react"
import {
  createChange,
  createPreview,
  createRovingFocus,
  css,
  definePrimitive,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { CheckIcon } from "lucide-react"

const faces: Record<string, { name: string; kind: string; family: string }> = {
  modern: {
    name: "Modern",
    kind: "Sans serif",
    family: "ui-sans-serif, system-ui, sans-serif",
  },
  classic: {
    name: "Classic",
    kind: "Serif",
    family: "ui-serif, serif",
  },
  typewriter: {
    name: "Typewriter",
    kind: "Monospace",
    family: "ui-monospace, monospace",
  },
  handwritten: {
    name: "Handwritten",
    kind: "Script",
    family: "cursive",
  },
}

type TypefacesState = {
  value: string
  preview: string | null
  focused: string | null
}

const typefaces = definePrimitive({
  name: "typefaces",
  state: (): TypefacesState => ({
    value: "modern",
    preview: null,
    focused: null,
  }),
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    return {
      roving: createRovingFocus<TypefacesState, { value: string }>(context, {
        slot: "face",
        key: "focused",
        preferred: (item) => store.get().value === item.key,
      }),
      preview: createPreview<TypefacesState>(context, {
        key: "preview",
        slot: "face",
        value: () => store.get().value,
        choose: (key, details) => change("value", key, details),
        label: (key) => faces[key].name,
      }),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    list: slot({
      attrs: () => ({ role: "listbox" }),
      on: {
        focusout: (event, { el, api }) => {
          if (!el?.contains(event.relatedTarget as Node)) {
            api.preview.clear({ reason: "focus-out", event })
          }
        },
      },
    }),
    face: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        role: "option",
        "aria-selected": String(state.value === part.key),
        tabindex: part.api.roving.tabIndex(state, part),
        "data-previewing": state.preview === part.key ? "" : undefined,
        style: css({ "--face": faces[part.key].family }),
      }),
      on: {
        pointerenter: (event, { api, key }) =>
          api.preview.show(key, { reason: "item-hover", event }),
        pointerleave: (event, { api }) =>
          api.preview.clear({ reason: "item-hover", event }),
        click: (event, { api, key }) => api.preview.choose(key, { event }),
        keydown: (event, { el, api, key }) => {
          if (api.preview.keydown(event, key)) {
            return
          }
          const moved = api.roving.keydown(event, el!)
          if (moved) {
            api.preview.show(moved.key, { reason: "list-navigation", event })
          }
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    page: slot({
      attrs: (state) => ({
        style: css({ "--face": faces[state.preview ?? state.value].family }),
      }),
    }),
  }),
})

const parts = createParts(typefaces, {
  root: "div",
  list: "div",
  face: "div",
  page: "article",
})

const Typefaces = parts.Root

const TypefacesList = parts.List

const TypefacesFace = parts.Face

const TypefacesPage = parts.Page

function Example() {
  return (
    <Typefaces>
      <TypefacesList aria-label="Font">
        {Object.entries(faces).map(([key, face]) => (
          <TypefacesFace key={key} value={key}>
            <span>{face.name}</span>
            <span data-slot="hint">{face.kind}</span>
            <CheckIcon aria-hidden="true" />
          </TypefacesFace>
        ))}
      </TypefacesList>
      <TypefacesPage>
        <h3>Trip Notes</h3>
        <p>
          The ferry leaves at nine. The bakery by the dock opens at seven, so
          there is time for coffee first.
        </p>
        <p>Bring a jacket for the ride back.</p>
      </TypefacesPage>
    </Typefaces>
  )
}

export { Example }
