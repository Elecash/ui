import * as React from "react"
import {
  createTreeCollection,
  css,
  definePrimitive,
  treeDataNodes,
  visibleTreeRows,
  type TreeItemData,
  type TreeRow,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { ChevronRightIcon } from "lucide-react"

const sections: TreeItemData[] = [
  {
    value: "start",
    label: "Getting Started",
    children: [
      { value: "introduction", label: "Introduction", href: "#introduction" },
      { value: "installation", label: "Installation", href: "#installation" },
      { value: "first-site", label: "Your First Site", href: "#first-site" },
    ],
  },
  {
    value: "guides",
    label: "Guides",
    children: [
      {
        value: "content",
        label: "Writing Content",
        children: [
          { value: "pages", label: "Pages", href: "#pages" },
          { value: "images", label: "Images", href: "#images" },
        ],
      },
      { value: "themes", label: "Themes", href: "#themes" },
      { value: "publishing", label: "Publishing", href: "#publishing" },
    ],
  },
  {
    value: "reference",
    label: "Reference",
    children: [
      { value: "settings", label: "Settings", href: "#settings" },
      { value: "commands", label: "Commands", href: "#commands" },
      { value: "plugins", label: "Plugins", disabled: true },
    ],
  },
  { value: "help", label: "Help", href: "#help" },
]

const summaries: Record<string, string> = {
  introduction: "What you can build, and how the pieces fit together.",
  installation: "Install the tools and check that everything runs.",
  "first-site": "Make a small site with two pages and a menu.",
  pages: "Add a page, give it a title, and link to it from the menu.",
  images: "Add photos and choose how large they show.",
  themes: "Pick colors and fonts that suit your site.",
  publishing: "Put your site online and update it later.",
  settings: "Every setting, what it does and its default.",
  commands: "Every command you can run, with an example of each.",
  help: "Where to ask a question or report a problem.",
}

type DocnavState = { current: string; expanded: string[] }

type DocnavPage = {
  title: string
  summary: string
  path: string[]
}

const docnav = definePrimitive({
  name: "docnav",
  state: (): DocnavState => ({ current: "installation", expanded: ["start"] }),
  api: (context) => {
    const { store } = context
    const nodes = treeDataNodes(sections)
    const tree = createTreeCollection(nodes)
    const items = Object.fromEntries(nodes.map(({ key, item }) => [key, item]))
    const pages = tree.keys().filter((key) => items[key].href)
    const neighbor = (current: string, direction: string) =>
      pages[pages.indexOf(current) + (direction === "next" ? 1 : -1)]
    const go = (key: string) => {
      const expanded = store.get().expanded
      store.set({
        current: key,
        expanded: [...new Set([...expanded, ...tree.ancestors(key)])],
      })
    }
    return {
      tree,
      items,
      go,
      neighbor,
      step(direction: string) {
        const target = neighbor(store.get().current, direction)
        if (target) {
          go(target)
        }
      },
      toggle(key: string) {
        const expanded = store.get().expanded
        store.set({
          expanded: expanded.includes(key)
            ? expanded.filter((other) => other !== key)
            : [...expanded, key],
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot({}),
    nav: slot<object, { rows: TreeRow[] }>({
      state: (state) => ({ rows: visibleTreeRows(sections, state.expanded) }),
    }),
    section: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        type: "button",
        "aria-expanded": String(state.expanded.includes(key)),
        style: css({ "--level": String(api.tree.level(key)) }),
      }),
      press: ({ api, key }) => api.toggle(key),
    }),
    link: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        href: api.items[key].href,
        "aria-current": state.current === key ? "page" : undefined,
        style: css({ "--level": String(api.tree.level(key)) }),
      }),
      on: {
        click: (event, { api, key }) => {
          event.preventDefault()
          api.go(key)
        },
      },
    }),
    page: slot<object, DocnavPage>({
      state: (state, { api }) => ({
        title: api.items[state.current].label,
        summary: summaries[state.current],
        path: api.tree
          .ancestors(state.current)
          .map((key) => api.items[key].label),
      }),
    }),
    step: slot<{ value: string }, { title: string | undefined }>({
      props: { value: "string" },
      state: (state, { api, key }) => {
        const target = api.neighbor(state.current, key)
        return { title: target && api.items[target].label }
      },
      attrs: (state, { api, key }) => ({
        type: "button",
        "aria-disabled": api.neighbor(state.current, key) ? undefined : "true",
      }),
      press: ({ api, key }) => api.step(key),
    }),
  }),
})

const parts = createParts(docnav, {
  root: "div",
  nav: "nav",
  section: "button",
  link: "a",
  page: "article",
  step: "button",
})

const Docnav = parts.Root

const DocnavNav = parts.Nav

const DocnavSection = parts.Section

const DocnavLink = parts.Link

const DocnavPage = parts.Page

const DocnavStep = parts.Step

function Example() {
  return (
    <Docnav>
      <DocnavNav aria-label="Docs">
        {({ rows }) => (
          <ul>
            {rows.map(({ item, level }) => (
              <li key={item.value}>
                {item.children ? (
                  <DocnavSection value={item.value}>
                    <span>{item.label}</span>
                    <ChevronRightIcon aria-hidden="true" data-mirror />
                  </DocnavSection>
                ) : item.disabled ? (
                  <span
                    aria-disabled="true"
                    data-slot="docnav-soon"
                    style={{ "--level": level } as React.CSSProperties}
                  >
                    {item.label}
                    <span data-slot="badge">Soon</span>
                  </span>
                ) : (
                  <DocnavLink value={item.value}>{item.label}</DocnavLink>
                )}
              </li>
            ))}
          </ul>
        )}
      </DocnavNav>
      <DocnavPage aria-label="Page">
        {({ title, summary, path }) => (
          <>
            <span data-slot="hint">{path.join(" / ")}</span>
            <h3>{title}</h3>
            <p>{summary}</p>
            <div data-slot="docnav-pager">
              <DocnavStep value="previous">
                {({ title }) => (
                  <>
                    <span data-slot="hint">Previous</span>
                    {title}
                  </>
                )}
              </DocnavStep>
              <DocnavStep value="next">
                {({ title }) => (
                  <>
                    <span data-slot="hint">Next</span>
                    {title}
                  </>
                )}
              </DocnavStep>
            </div>
          </>
        )}
      </DocnavPage>
    </Docnav>
  )
}

export { Example }
