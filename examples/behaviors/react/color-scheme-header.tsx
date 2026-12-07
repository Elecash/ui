import * as React from "react"
import {
  createColorScheme,
  createLocalStorage,
  definePrimitive,
  type ColorSchemeState,
} from "@ui-sdk/core"
import { Preferences } from "@ui-sdk/react/preferences"
import { createParts } from "@ui-sdk/react/primitive"
import {
  CakeSliceIcon,
  CookingPotIcon,
  CroissantIcon,
  type LucideIcon,
  MoonIcon,
  SaladIcon,
  SoupIcon,
  SunIcon,
} from "lucide-react"

const sections: Record<
  string,
  {
    label: string
    heading: string
    items: { title: string; detail: string; hue: number; icon: LucideIcon }[]
  }
> = {
  recipes: {
    label: "Recipes",
    heading: "This Week",
    items: [
      { title: "Lemon Pasta", detail: "20 min", hue: 95, icon: SaladIcon },
      { title: "Tomato Soup", detail: "35 min", hue: 35, icon: SoupIcon },
      {
        title: "Berry Crumble",
        detail: "50 min",
        hue: 350,
        icon: CakeSliceIcon,
      },
    ],
  },
  guides: {
    label: "Guides",
    heading: "Start Here",
    items: [
      {
        title: "Knife Basics",
        detail: "5 min read",
        hue: 240,
        icon: CookingPotIcon,
      },
      {
        title: "Stock a Pantry",
        detail: "8 min read",
        hue: 60,
        icon: SoupIcon,
      },
      {
        title: "Bake Bread",
        detail: "6 min read",
        hue: 75,
        icon: CroissantIcon,
      },
    ],
  },
  saved: {
    label: "Saved",
    heading: "Saved by You",
    items: [
      {
        title: "Garlic Bread",
        detail: "15 min",
        hue: 80,
        icon: CroissantIcon,
      },
      { title: "Green Salad", detail: "10 min", hue: 140, icon: SaladIcon },
      {
        title: "Carrot Cake",
        detail: "70 min",
        hue: 50,
        icon: CakeSliceIcon,
      },
    ],
  },
}

const colorScheme = createColorScheme({
  storage: createLocalStorage("ui-sdk-site-color-scheme"),
})

type MastheadState = {
  colorScheme: ColorSchemeState
  section: string
}

const masthead = definePrimitive({
  name: "masthead",
  state: (): MastheadState => ({
    colorScheme: colorScheme.initialState,
    section: "recipes",
  }),
  api: (context) => ({
    toggle(event?: Event) {
      const { system, resolved } = context.store.get().colorScheme
      const next = resolved === "dark" ? "light" : "dark"
      colorScheme.set(next === system ? "system" : next, {
        reason: "toggle-press",
        event,
      })
    },
    open(section: string) {
      context.store.set({ section })
    },
  }),
  slots: (slot) => ({
    root: slot<object, { section: string }>({
      state: (state) => ({ section: state.section }),
      bind: (_el, part) => colorScheme.follow(part.store, "colorScheme"),
    }),
    link: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { key }) => ({
        type: "button",
        "aria-current": state.section === key ? "page" : undefined,
      }),
      press: ({ api, key }) => api.open(key),
    }),
    toggle: slot({
      attrs: (state) => ({
        type: "button",
        "aria-pressed": String(state.colorScheme.resolved === "dark"),
      }),
      press: ({ api }, event) => api.toggle(event),
    }),
  }),
})

const parts = createParts(masthead, {
  root: "div",
  link: "button",
  toggle: "button",
})

const Masthead = parts.Root

const MastheadLink = parts.Link

const MastheadToggle = parts.Toggle

function Example() {
  return (
    <Preferences preferences={[colorScheme]}>
      <Masthead>
        {({ section }) => (
          <>
            <header data-slot="masthead-bar">
              <span data-slot="masthead-brand">
                <CookingPotIcon aria-hidden="true" />
                <strong>Weeknight Kitchen</strong>
              </span>
              <nav aria-label="Site">
                {Object.entries(sections).map(([key, { label }]) => (
                  <MastheadLink key={key} value={key}>
                    {label}
                  </MastheadLink>
                ))}
              </nav>
              <MastheadToggle aria-label="Dark Mode">
                <SunIcon aria-hidden="true" data-show="light" />
                <MoonIcon aria-hidden="true" data-show="dark" />
              </MastheadToggle>
            </header>
            <div data-slot="masthead-main">
              <h3>{sections[section].heading}</h3>
              <ul>
                {sections[section].items.map(
                  ({ title, detail, hue, icon: Icon }) => (
                    <li
                      key={title}
                      style={{ "--hue": hue } as React.CSSProperties}
                    >
                      <span data-slot="masthead-thumb">
                        <Icon aria-hidden="true" />
                      </span>
                      <strong>{title}</strong>
                      <span data-slot="hint">{detail}</span>
                    </li>
                  )
                )}
              </ul>
            </div>
          </>
        )}
      </Masthead>
    </Preferences>
  )
}

export {
  colorScheme,
  Example,
  Masthead,
  masthead,
  MastheadLink,
  MastheadToggle,
  type MastheadState,
}
