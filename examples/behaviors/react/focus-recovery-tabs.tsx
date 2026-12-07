import * as React from "react"
import {
  announce,
  createFocusRecovery,
  createRovingFocus,
  definePrimitive,
  idPart,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { Plus, X } from "lucide-react"

const drafts: Record<string, string> = {
  "notes.md":
    "# Trip notes\n\nThe ferry leaves at nine.\nPack the tent the night before.\nAsk Sam about the stove.",
  "budget.csv": "item,cost\nferry,48\ncampsite,60\nfood,85",
  "packing.txt": "Tent\nSleeping bags\nCamp stove\nRain jackets\nHeadlamps",
  "route.txt":
    "Harbor to North Point, 40 min\nNorth Point to camp, 3 km on foot",
}

type WorkbenchState = {
  files: string[]
  active: string | null
  focused: string | null
  untitled: number
}

const workbench = definePrimitive({
  name: "workbench",
  state: (): WorkbenchState => ({
    files: Object.keys(drafts),
    active: "notes.md",
    focused: null,
    untitled: 0,
  }),
  api: (context) => {
    const { store } = context
    const roving = createRovingFocus<WorkbenchState, { value: string }>(
      context,
      {
        slot: "tab",
        key: "focused",
        orientation: () => "horizontal",
        remember: false,
        preferred: (tab) => tab.key === store.get().active,
        claims: (state, tab) => tab.key === state.active,
      }
    )
    return {
      roving,
      recovery: createFocusRecovery({
        fallback: () => {
          const { active } = store.get()
          return active
            ? context.element("tab", active)
            : context.element("add")
        },
      }),
      open: (name: string) => store.set({ active: name }),
      close(name: string) {
        const { files, active } = store.get()
        const rest = files.filter((other) => other !== name)
        const beside = rest[files.indexOf(name)] ?? rest.at(-1) ?? null
        store.set({ files: rest, active: active === name ? beside : active })
        announce(`${name} closed.`)
      },
      add() {
        const { files, untitled } = store.get()
        const name = `untitled-${untitled + 1}.txt`
        store.set({
          files: [...files, name],
          active: name,
          untitled: untitled + 1,
        })
        roving.focus(name)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { files: string[]; active: string | null }>({
      state: (state) => ({ files: state.files, active: state.active }),
    }),
    tabs: slot({ attrs: () => ({ role: "tablist" }) }),
    file: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        role: "presentation",
        "data-selected": state.active === part.key ? "" : undefined,
      }),
      on: {
        focusin: (_event, { el }) =>
          el?.scrollIntoView({ block: "nearest", inline: "nearest" }),
      },
      bind: (el, part) => part.api.recovery.bind(el, part),
    }),
    tab: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        role: "tab",
        id: `${part.id}-tab-${idPart(part.key)}`,
        "aria-selected": String(state.active === part.key),
        "aria-controls": `${part.id}-panel`,
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      press: ({ api, key }) => api.open(key),
      on: {
        focus: (_event, { api, key }) => api.open(key),
        keydown: (event, { el, api, key }) => {
          if (event.key === "Delete") {
            event.preventDefault()
            api.close(key)
          } else {
            api.roving.keydown(event, el!)
          }
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    close: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button", tabindex: "-1" }),
      press: ({ api, key }) => api.close(key),
    }),
    add: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.add(),
    }),
    panel: slot({
      present: (state) => state.active !== null,
      attrs: (state, part) => ({
        role: "tabpanel",
        id: `${part.id}-panel`,
        tabindex: "0",
        "aria-labelledby": `${part.id}-tab-${idPart(state.active ?? "")}`,
      }),
    }),
  }),
})

const parts = createParts(workbench, {
  root: "div",
  tabs: "div",
  file: "div",
  tab: "button",
  close: "button",
  add: "button",
  panel: "div",
})

const Workbench = parts.Root

const WorkbenchTabs = parts.Tabs

const WorkbenchFile = parts.File

const WorkbenchTab = parts.Tab

const WorkbenchClose = parts.Close

const WorkbenchAdd = parts.Add

const WorkbenchPanel = parts.Panel

function Example() {
  return (
    <Workbench>
      {({ files, active }) => (
        <>
          <div data-slot="workbench-bar">
            <WorkbenchTabs aria-label="Open files">
              {files.map((name) => (
                <WorkbenchFile key={name} value={name}>
                  <WorkbenchTab value={name}>{name}</WorkbenchTab>
                  <WorkbenchClose value={name} aria-label={`Close ${name}`}>
                    <X aria-hidden="true" />
                  </WorkbenchClose>
                </WorkbenchFile>
              ))}
            </WorkbenchTabs>
            <WorkbenchAdd aria-label="New File">
              <Plus aria-hidden="true" />
            </WorkbenchAdd>
          </div>
          <WorkbenchPanel>
            <ol>
              {(drafts[active ?? ""] ?? "").split("\n").map((line, index) => (
                <li key={index}>{line}</li>
              ))}
            </ol>
          </WorkbenchPanel>
          {!files.length && <p data-slot="hint">No open files.</p>}
        </>
      )}
    </Workbench>
  )
}

export { Example }
