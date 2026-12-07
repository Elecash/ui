import * as React from "react"
import {
  announce,
  createRovingFocus,
  createVirtualizer,
  css,
  definePrimitive,
  type VirtualItem,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"

const firstNames = [
  "Ada",
  "Alma",
  "Aria",
  "Arlo",
  "Asher",
  "Bea",
  "Beau",
  "Blair",
  "Bodhi",
  "Bruno",
  "Cara",
  "Cleo",
  "Colette",
  "Cyrus",
  "Dara",
  "Dev",
  "Dina",
  "Dorian",
  "Eden",
  "Elio",
  "Elsa",
  "Emeka",
  "Esme",
  "Farah",
  "Felix",
  "Fiona",
  "Freya",
  "Gemma",
  "Gideon",
  "Greta",
  "Gus",
  "Hana",
  "Harriet",
  "Hollis",
  "Hugo",
  "Ida",
  "Imani",
  "Inès",
  "Ivo",
  "Jade",
  "Jonas",
  "Jun",
  "Juno",
  "Kai",
  "Kenji",
  "Kira",
  "Kofi",
  "Lena",
  "Leo",
  "Lior",
  "Luca",
  "Lyra",
  "Mae",
  "Malik",
  "Mara",
  "Mateo",
  "Mina",
  "Nadia",
  "Nell",
  "Nico",
  "Noor",
  "Odette",
  "Olive",
  "Omar",
  "Otis",
  "Pablo",
  "Pax",
  "Pia",
  "Priya",
  "Quentin",
  "Quinn",
  "Rafa",
  "Remy",
  "Rhea",
  "Rosa",
  "Ruben",
  "Sami",
  "Sana",
  "Silas",
  "Sol",
  "Suki",
  "Tara",
  "Teo",
  "Tess",
  "Tomasz",
  "Uma",
  "Uri",
  "Vera",
  "Vida",
  "Viggo",
  "Wes",
  "Willa",
  "Wren",
  "Xavi",
  "Ximena",
  "Yara",
  "Yusuf",
  "Zara",
  "Zeke",
  "Zoe",
]

const surnames = [
  "Ash",
  "Birch",
  "Bram",
  "Clay",
  "Elder",
  "Fern",
  "Hazel",
  "Marsh",
  "Oak",
  "Thorn",
]
  .flatMap((start) =>
    [
      "brook",
      "by",
      "combe",
      "field",
      "ford",
      "gate",
      "ley",
      "more",
      "wick",
      "wood",
    ].map((end) => start + end)
  )
  .sort((a, b) => a.localeCompare(b))

const teams = [
  "Design",
  "Engineering",
  "Finance",
  "Marketing",
  "Operations",
  "Research",
  "Sales",
  "Support",
]

type Entry = {
  letter: string
  contact?: { name: string; initials: string; team: string; position: number }
}

const entries: Entry[] = []

firstNames.forEach((first, row) => {
  if (first[0] !== firstNames[row - 1]?.[0]) {
    entries.push({ letter: first[0] })
  }
  surnames.forEach((last, column) => {
    const position = row * surnames.length + column
    entries.push({
      letter: first[0],
      contact: {
        name: `${first} ${last}`,
        initials: first[0] + last[0],
        team: teams[(position * 7) % teams.length],
        position,
      },
    })
  })
})

const total = firstNames.length * surnames.length

const letters = [...new Set(firstNames.map((name) => name[0]))]

const headingHeight = 28

const rowHeight = 48

type PhonebookState = {
  items: VirtualItem[]
  size: number
  letter: string
  active: number | null
  selected: number | null
  focusedLetter: string | null
}

const isContact = (index: number) => entries[index]?.contact !== undefined

const phonebook = definePrimitive({
  name: "phonebook",
  state: (): PhonebookState => ({
    items: [],
    size: 0,
    letter: letters[0],
    active: null,
    selected: null,
    focusedLetter: null,
  }),
  api: (context) => {
    const { store } = context
    const virtual = createVirtualizer({
      count: () => entries.length,
      estimate: (index) => (isContact(index) ? rowHeight : headingHeight),
      keep: () => {
        const { active } = store.get()
        return active === null ? [] : [active]
      },
    })
    const topIndex = () => {
      const top = context.element("list")?.scrollTop ?? 0
      const items = virtual.items()
      return (items.find((item) => item.start + item.size > top) ?? items[0])
        ?.index
    }
    context.onDestroy(
      virtual.subscribe(() => {
        const index = topIndex()
        store.set({
          items: virtual.items(),
          size: virtual.size(),
          letter: index === undefined ? letters[0] : entries[index].letter,
        })
      })
    )
    const step = (from: number, by: number) => {
      let index = from
      for (let moved = 0; moved < Math.abs(by);) {
        const next = index + Math.sign(by)
        if (next < 0 || next >= entries.length) {
          break
        }
        index = next
        if (isContact(index)) {
          moved++
        }
      }
      return isContact(index) ? index : from
    }
    const highlight = (index: number) => {
      store.set({ active: index })
      virtual.scrollToIndex(index)
    }
    const jump = (letter: string) => {
      const heading = entries.findIndex((entry) => entry.letter === letter)
      store.set({ active: heading + 1 })
      virtual.scrollToIndex(heading, { align: "start" })
    }
    return {
      virtual,
      roving: createRovingFocus<PhonebookState, { value: string }>(context, {
        slot: "jump",
        key: "focusedLetter",
      }),
      jump,
      announceJump(letter: string) {
        const count = entries.filter(
          (entry) => entry.contact && entry.letter === letter
        ).length
        announce(`${count} contacts under ${letter}`)
      },
      choose(index: number) {
        store.set({ active: index, selected: index })
      },
      focusList() {
        if (store.get().active === null) {
          const top = topIndex() ?? 0
          store.set({ active: isContact(top) ? top : top + 1 })
        }
      },
      keydown(event: KeyboardEvent) {
        const { active } = store.get()
        const current = active ?? 1
        const page = Math.max(
          1,
          Math.floor((context.element("list")?.clientHeight ?? 0) / rowHeight) -
            1
        )
        const key = event.key
        if (event.altKey || event.ctrlKey || event.metaKey) {
          return
        }
        if (key === "ArrowDown") {
          highlight(step(current, 1))
        } else if (key === "ArrowUp") {
          highlight(step(current, -1))
        } else if (key === "PageDown") {
          highlight(step(current, page))
        } else if (key === "PageUp") {
          highlight(step(current, -page))
        } else if (key === "Home") {
          store.set({ active: 1 })
          virtual.scrollToIndex(0, { align: "start" })
        } else if (key === "End") {
          highlight(entries.length - 1)
        } else if (key === "Enter" || key === " ") {
          store.set({ active: current, selected: current })
        } else if (letters.includes(key.toUpperCase())) {
          jump(key.toUpperCase())
        } else {
          return
        }
        event.preventDefault()
      },
    }
  },
  slots: (slot) => ({
    root: slot<
      object,
      { items: VirtualItem[]; letter: string; selected: number | null }
    >({
      state: (state) => ({
        items: state.items,
        letter: state.letter,
        selected: state.selected,
      }),
    }),
    list: slot({
      attrs: (state, part) => ({
        role: "listbox",
        tabindex: "0",
        "aria-activedescendant":
          state.active === null ? undefined : `${part.id}-${state.active}`,
        style: css({ overflow: "auto" }),
      }),
      on: {
        keydown: (event, { api }) => api.keydown(event),
        focus: (_event, { api }) => api.focusList(),
      },
      bind: (el, { api }) => api.virtual.connect(el),
    }),
    body: slot({
      attrs: (state) => ({
        style: css({ position: "relative", height: `${state.size}px` }),
      }),
    }),
    heading: slot<{ value: string; start: number }>({
      props: { value: "string", start: "number" },
      attrs: (_state, { props }) => ({
        "aria-hidden": "true",
        style: css({
          position: "absolute",
          top: "0",
          left: "0",
          right: "0",
          height: `${headingHeight}px`,
          transform: `translateY(${props.start}px)`,
        }),
      }),
    }),
    contact: slot<{ value: string; index: number; start: number }>({
      props: { value: "string", index: "number", start: "number" },
      attrs: (state, { id, props }) => ({
        role: "option",
        id: `${id}-${props.index}`,
        "aria-selected": String(state.selected === props.index),
        "aria-setsize": String(total),
        "aria-posinset": String(
          (entries[props.index].contact?.position ?? 0) + 1
        ),
        "data-highlighted": state.active === props.index ? "" : undefined,
        style: css({
          position: "absolute",
          top: "0",
          left: "0",
          right: "0",
          height: `${rowHeight}px`,
          transform: `translateY(${props.start}px)`,
        }),
      }),
      on: { click: (_event, { api, props }) => api.choose(props.index) },
    }),
    index: slot({
      attrs: () => ({
        role: "toolbar",
        "aria-orientation": "vertical",
        style: css({ "touch-action": "none" }),
      }),
      on: {
        pointerdown: (event, { el, api }) => {
          event.preventDefault()
          el!.setPointerCapture(event.pointerId)
          api.jump(letterAt(el!, event.clientY))
        },
        pointermove: (event, { el, api }) => {
          if (el!.hasPointerCapture(event.pointerId)) {
            api.jump(letterAt(el!, event.clientY))
          }
        },
        pointerup: (event, { el, api }) =>
          api.announceJump(letterAt(el!, event.clientY)),
      },
    }),
    jump: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => ({
        type: "button",
        "aria-label": `Jump to ${part.key}`,
        "aria-current": state.letter === part.key ? "true" : undefined,
        tabindex: part.api.roving.tabIndex(state, part),
      }),
      press: ({ api, key }) => {
        api.jump(key)
        api.announceJump(key)
      },
      on: { keydown: (event, { el, api }) => api.roving.keydown(event, el!) },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
})

function letterAt(rail: HTMLElement, y: number) {
  const box = rail.getBoundingClientRect()
  const at = Math.floor(((y - box.top) / box.height) * letters.length)
  return letters[Math.min(letters.length - 1, Math.max(0, at))]
}

const parts = createParts(phonebook, {
  root: "div",
  list: "div",
  body: "div",
  heading: "div",
  contact: "div",
  index: "div",
  jump: "button",
})

const Phonebook = parts.Root

const PhonebookList = parts.List

const PhonebookBody = parts.Body

const PhonebookHeading = parts.Heading

const PhonebookContact = parts.Contact

const PhonebookIndex = parts.Index

const PhonebookJump = parts.Jump

function Example() {
  return (
    <Phonebook>
      {({ items, selected }) => (
        <>
          <div data-slot="phonebook-top">
            <h3>Contacts</h3>
            <span data-slot="hint">
              {selected === null
                ? `${total.toLocaleString("en-US")} people`
                : entries[selected].contact?.name}
            </span>
          </div>
          <div data-slot="phonebook-main">
            <PhonebookList aria-label="Contacts">
              <PhonebookBody>
                {items.map((item) => {
                  const { letter, contact } = entries[item.index]
                  return contact ? (
                    <PhonebookContact
                      key={item.key}
                      value={item.key}
                      index={item.index}
                      start={item.start}
                    >
                      <span
                        data-slot="phonebook-avatar"
                        aria-hidden="true"
                        style={
                          {
                            "--hue": (contact.position * 47) % 360,
                          } as React.CSSProperties
                        }
                      >
                        {contact.initials}
                      </span>
                      <span data-slot="phonebook-name">
                        {contact.name}
                        <span data-slot="hint">{contact.team}</span>
                      </span>
                    </PhonebookContact>
                  ) : (
                    <PhonebookHeading
                      key={item.key}
                      value={item.key}
                      start={item.start}
                    >
                      {letter}
                    </PhonebookHeading>
                  )
                })}
              </PhonebookBody>
            </PhonebookList>
            <PhonebookIndex aria-label="Jump to letter">
              {letters.map((letter) => (
                <PhonebookJump key={letter} value={letter}>
                  {letter}
                </PhonebookJump>
              ))}
            </PhonebookIndex>
          </div>
        </>
      )}
    </Phonebook>
  )
}

export {
  Example,
  phonebook,
  Phonebook,
  PhonebookBody,
  PhonebookContact,
  PhonebookHeading,
  PhonebookIndex,
  PhonebookJump,
  PhonebookList,
  type PhonebookState,
}
