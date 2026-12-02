import * as React from "react"
import { createRovingFocus, definePrimitive, selects } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import {
  BoldIcon,
  ItalicIcon,
  RemoveFormattingIcon,
  TextAlignCenterIcon,
  TextAlignEndIcon,
  TextAlignStartIcon,
  UnderlineIcon,
  type LucideIcon,
} from "lucide-react"

const groups: {
  label: string
  tools: { value: string; label: string; icon: LucideIcon }[]
}[] = [
  {
    label: "Text style",
    tools: [
      { value: "bold", label: "Bold", icon: BoldIcon },
      { value: "italic", label: "Italic", icon: ItalicIcon },
      { value: "underline", label: "Underline", icon: UnderlineIcon },
    ],
  },
  {
    label: "Alignment",
    tools: [
      { value: "left", label: "Align Left", icon: TextAlignStartIcon },
      { value: "center", label: "Align Center", icon: TextAlignCenterIcon },
      { value: "right", label: "Align Right", icon: TextAlignEndIcon },
    ],
  },
  {
    label: "Reset",
    tools: [
      { value: "clear", label: "Clear Formatting", icon: RemoveFormattingIcon },
    ],
  },
]

const alignments = ["left", "center", "right"]

type MemoState = { focused: string | null; marks: string[]; align: string }

const isDisabled = (state: MemoState, tool: string) =>
  tool === "clear" && state.marks.length === 0 && state.align === "left"

const memo = definePrimitive({
  name: "memo-editor",
  state: (): MemoState => ({ focused: null, marks: [], align: "left" }),
  api: (context) => {
    const { store } = context
    return {
      roving: createRovingFocus<MemoState, { value: string }>(context, {
        slot: "tool",
        key: "focused",
        orientation: () => "horizontal",
        disabled: (item) => isDisabled(store.get(), item.key),
      }),
      apply(tool: string) {
        const state = store.get()
        if (isDisabled(state, tool)) {
          return
        }
        if (tool === "clear") {
          store.set({ marks: [], align: "left" })
        } else if (alignments.includes(tool)) {
          store.set({ align: tool })
        } else {
          store.set({
            marks: state.marks.includes(tool)
              ? state.marks.filter((mark) => mark !== tool)
              : [...state.marks, tool],
          })
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    toolbar: slot({ attrs: () => ({ role: "toolbar" }) }),
    group: slot({ attrs: () => ({ role: "group" }) }),
    tool: slot<{ value: string }>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => {
        const pressed =
          state.marks.includes(part.key) || state.align === part.key
        return {
          type: "button",
          tabindex: part.api.roving.tabIndex(state, part),
          "aria-pressed": part.key === "clear" ? undefined : String(pressed),
          "aria-disabled": isDisabled(state, part.key) ? "true" : undefined,
        }
      },
      press: ({ api, key }) => api.apply(key),
      on: { keydown: (event, { el, api }) => api.roving.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    page: slot({
      attrs: (state) => ({
        "data-marks": state.marks.join(" "),
        "data-align": state.align,
      }),
    }),
  }),
})

const parts = createParts(memo, {
  root: "div",
  toolbar: "div",
  group: "div",
  tool: "button",
  page: "textarea",
})

const Memo = parts.Root

const MemoToolbar = parts.Toolbar

const MemoGroup = parts.Group

const MemoTool = parts.Tool

const MemoPage = parts.Page

function Example() {
  return (
    <Memo>
      <MemoToolbar aria-label="Formatting">
        {groups.map((group) => (
          <MemoGroup key={group.label} aria-label={group.label}>
            {group.tools.map(({ value, label, icon: Icon }) => (
              <MemoTool key={value} value={value} aria-label={label}>
                <Icon aria-hidden="true" />
              </MemoTool>
            ))}
          </MemoGroup>
        ))}
      </MemoToolbar>
      <MemoPage
        aria-label="Card message"
        defaultValue={
          "Happy birthday, Sam!\n\nHope the year ahead is full of good food, long walks and time for the things you love.\n\nSee you on Saturday."
        }
      />
    </Memo>
  )
}

export { Example }
