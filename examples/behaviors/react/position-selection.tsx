import * as React from "react"
import {
  bindLayer,
  createRovingFocus,
  css,
  definePrimitive,
  position,
  selects,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  BoldIcon,
  ItalicIcon,
  StrikethroughIcon,
  UnderlineIcon,
} from "lucide-react"

const formats = [
  { value: "bold", label: "Bold", icon: BoldIcon },
  { value: "italic", label: "Italic", icon: ItalicIcon },
  { value: "underline", label: "Underline", icon: UnderlineIcon },
  { value: "strikeThrough", label: "Strikethrough", icon: StrikethroughIcon },
]

const note = [
  "Day one starts at the harbor market. Get there early for fresh bread, then walk the old town before the tour buses arrive.",
  "Ferry tickets are cheaper online. Pack a warm jacket for the evening boat back, and leave room in the bag for olive oil.",
  "Dinner on Saturday is booked for eight. Ask for a table on the terrace if the evening is warm.",
]

type WriterState = {
  open: boolean
  marks: string[]
  focused: string | null
}

const sameRange = (a: Range | null, b: Range) =>
  !!a &&
  a.compareBoundaryPoints(Range.START_TO_START, b) === 0 &&
  a.compareBoundaryPoints(Range.END_TO_END, b) === 0

const writer = definePrimitive({
  name: "writer",
  state: (): WriterState => ({ open: false, marks: [], focused: null }),
  api: (context) => {
    const { store } = context
    let range: Range | null = null
    let dismissed: Range | null = null
    let pressing = false
    const editor = () => context.element("editor")
    const inToolbar = () =>
      !!context.element("toolbar")?.contains(document.activeElement)
    const marks = () =>
      formats
        .map((format) => format.value)
        .filter((format) => document.queryCommandState(format))
    const api = {
      editor,
      roving: createRovingFocus<WriterState, { value: string }>(context, {
        slot: "format",
        key: "focused",
        orientation: () => "horizontal",
        loop: () => true,
      }),
      selection: {
        getBoundingClientRect: () =>
          range?.getBoundingClientRect() ?? new DOMRect(),
      },
      read() {
        if (pressing || inToolbar()) {
          return
        }
        const selection = document.getSelection()
        const picked =
          selection && selection.rangeCount > 0 && !selection.isCollapsed
            ? selection.getRangeAt(0)
            : null
        range =
          picked && editor()?.contains(picked.commonAncestorContainer)
            ? picked.cloneRange()
            : null
        if (!range) {
          dismissed = null
        }
        const open = !!range && !sameRange(dismissed, range)
        store.set({ open, marks: open ? marks() : [] })
      },
      press(down: boolean) {
        pressing = down
        if (down) {
          dismissed = null
          store.set({ open: false })
        } else {
          api.read()
        }
      },
      format(command: string) {
        const button = inToolbar() ? document.activeElement : null
        document.execCommand(command)
        store.set({ marks: marks() })
        if (button instanceof HTMLElement) {
          button.focus({ preventScroll: true })
        }
      },
      close() {
        const back = inToolbar()
        dismissed = range
        store.set({ open: false })
        if (back) {
          editor()?.focus({ preventScroll: true })
        }
      },
      leave(event: FocusEvent) {
        const next = event.relatedTarget as Node | null
        if (
          !context.element("toolbar")?.contains(next) &&
          !editor()?.contains(next)
        ) {
          store.set({ open: false })
        }
      },
      keydown(event: KeyboardEvent) {
        if (event.altKey && event.key === "F10" && store.get().open) {
          event.preventDefault()
          api.roving.focus()
        }
      },
    }
    return api
  },
  slots: (slot) => ({
    root: slot({}),
    editor: slot({
      attrs: () => ({
        contenteditable: "true",
        role: "textbox",
        "aria-multiline": "true",
        "aria-keyshortcuts": "Alt+F10",
        spellcheck: "false",
      }),
      on: {
        pointerdown: (_event, { api }) => api.press(true),
        keydown: (event, { api }) => api.keydown(event),
        input: (_event, { api }) => api.read(),
      },
      bind: (_el, { api }) => {
        const read = () => api.read()
        const release = () => api.press(false)
        document.addEventListener("selectionchange", read)
        document.addEventListener("pointerup", release)
        document.addEventListener("pointercancel", release)
        return () => {
          document.removeEventListener("selectionchange", read)
          document.removeEventListener("pointerup", release)
          document.removeEventListener("pointercancel", release)
        }
      },
    }),
    toolbar: slot({
      present: (state) => state.open,
      attrs: () => ({
        role: "toolbar",
        style: css({ inset: "auto", margin: "0" }),
      }),
      on: {
        mousedown: (event) => event.preventDefault(),
        focusout: (event, { api }) => api.leave(event),
      },
      bind: (el, { api }) => {
        const stopLayer = bindLayer(el, {
          topLayer: true,
          contains: (target) => !!api.editor()?.contains(target),
          onDismiss: () => api.close(),
        })
        const stopPosition = position(api.selection, el, {
          side: "top",
          align: "center",
          sideOffset: 8,
        })
        return () => {
          stopPosition()
          stopLayer()
        }
      },
    }),
    format: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({
        type: "button",
        "aria-pressed": String(state.marks.includes(part.key)),
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      on: {
        keydown: (event, { el, api }) => api.roving.keydown(event, el!),
      },
      press: ({ api, key }) => api.format(key),
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(writer, {
  root: "div",
  editor: "div",
  toolbar: "div",
  format: "button",
})

const Writer = parts.Root

const WriterEditor = parts.Editor

const WriterToolbar = parts.Toolbar

const WriterFormat = parts.Format

function Example() {
  return (
    <Writer>
      <header>
        <h3>Weekend Trip</h3>
        <span data-slot="hint">Edited just now</span>
      </header>
      <WriterEditor
        aria-label="Weekend trip notes"
        suppressContentEditableWarning
      >
        {note.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </WriterEditor>
      <WriterToolbar aria-label="Format text">
        {formats.map(({ value, label, icon: Icon }) => (
          <WriterFormat key={value} value={value} aria-label={label}>
            <Icon aria-hidden="true" />
          </WriterFormat>
        ))}
      </WriterToolbar>
    </Writer>
  )
}

export { Example }
