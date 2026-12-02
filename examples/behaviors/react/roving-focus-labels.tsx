import * as React from "react"
import {
  createRovingFocus,
  css,
  definePrimitive,
  selects,
  type RovingFocusMoveContext,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const labels: Record<string, { name: string; color: string }> = {
  bug: { name: "Bug", color: "#e5484d" },
  feature: { name: "Feature", color: "#3e63dd" },
  design: { name: "Design", color: "#d6409f" },
  docs: { name: "Docs", color: "#30a46c" },
  accessibility: { name: "Accessibility", color: "#8e4ec6" },
  performance: { name: "Performance", color: "#f76b15" },
  question: { name: "Question", color: "#0d9bd8" },
  help: { name: "Help Wanted", color: "#12a594" },
  starter: { name: "Good First Issue", color: "#e2a336" },
  blocked: { name: "Blocked", color: "#8b8d98" },
}

type IssueState = { focused: string | null; applied: string[] }

type LabelProps = { value: string }

function inRow(
  { from, items }: RovingFocusMoveContext<LabelProps>,
  direction: 1 | -1
) {
  const beyond = items.filter(
    (item) => (item.el.offsetTop - from.el.offsetTop) * direction > 0
  )
  const nearest = direction > 0 ? beyond[0] : beyond[beyond.length - 1]
  const row = beyond.filter(
    (item) => item.el.offsetTop === nearest.el.offsetTop
  )
  const middle = (el: HTMLElement) => el.offsetLeft + el.offsetWidth / 2
  const distance = (el: HTMLElement) => Math.abs(middle(el) - middle(from.el))
  return row.sort((a, b) => distance(a.el) - distance(b.el))[0] ?? from
}

const issue = definePrimitive({
  name: "issue-labels",
  state: (): IssueState => ({ focused: null, applied: ["bug", "design"] }),
  api: (context) => {
    const { store } = context
    return {
      roving: createRovingFocus<IssueState, LabelProps>(context, {
        slot: "label",
        key: "focused",
        move: (event, movement) => {
          if (event.ctrlKey || event.metaKey) {
            return
          }
          const { from, items, rtl } = movement
          const index = items.findIndex((item) => item.key === from.key)
          const step = rtl ? -1 : 1
          switch (event.key) {
            case "ArrowRight":
              return (items[index + step] ?? from).key
            case "ArrowLeft":
              return (items[index - step] ?? from).key
            case "ArrowDown":
              return inRow(movement, 1).key
            case "ArrowUp":
              return inRow(movement, -1).key
            case "Home":
              return items[0].key
            case "End":
              return items[items.length - 1].key
          }
        },
      }),
      toggle(label: string) {
        const { applied } = store.get()
        store.set({
          applied: applied.includes(label)
            ? applied.filter((other) => other !== label)
            : [...applied, label],
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    list: slot({ attrs: () => ({ role: "group" }) }),
    label: slot<LabelProps>({
      props: { value: "string" },
      selects: selects({
        focused: ({ key }) => [key, null],
        applied: ({ key }) => [key],
      }),
      attrs: (state, part) => ({
        type: "button",
        tabindex: part.api.roving.tabIndex(state, part),
        "aria-pressed": String(state.applied.includes(part.key)),
        style: css({ "--label": labels[part.key].color }),
      }),
      press: ({ api, key }) => api.toggle(key),
      on: { keydown: (event, { el, api }) => api.roving.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

const parts = createParts(issue, { root: "div", list: "div", label: "button" })

const Issue = parts.Root

const IssueLabelList = parts.List

const IssueLabel = parts.Label

function Example() {
  const heading = React.useId()
  return (
    <Issue>
      <h3>Checkout button overlaps the footer</h3>
      <p data-slot="hint">#128 opened two days ago by Maya</p>
      <p data-slot="issue-labels-heading" id={heading}>
        Labels
      </p>
      <IssueLabelList aria-labelledby={heading}>
        {Object.entries(labels).map(([key, label]) => (
          <IssueLabel key={key} value={key}>
            {label.name}
          </IssueLabel>
        ))}
      </IssueLabelList>
    </Issue>
  )
}

export { Example }
