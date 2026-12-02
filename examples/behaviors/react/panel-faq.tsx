import * as React from "react"
import { bindPanel, definePrimitive, hiddenAttrs } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { ChevronDownIcon } from "lucide-react"

const questions = [
  {
    value: "arrive",
    question: "When will my order arrive?",
    answer: [
      "Most orders arrive in 3 to 5 working days.",
      "We email you a tracking link as soon as the parcel leaves us.",
    ],
  },
  {
    value: "address",
    question: "Can I change my delivery address?",
    answer: [
      "Yes, until the order ships. Open it from your account and choose a new address.",
    ],
  },
  {
    value: "returns",
    question: "How do returns work?",
    answer: [
      "Send anything back within 30 days, unused and in its box. Print a free label from your account and drop the parcel at any post office.",
    ],
  },
  {
    value: "abroad",
    question: "Do you ship abroad?",
    answer: [
      "We deliver to 40 countries. Any customs fees show at checkout, so there's nothing to pay at the door.",
    ],
  },
  {
    value: "gift",
    question: "Can I send an order as a gift?",
    answer: [
      "Tick Gift at checkout. We leave prices off the slip and add your note.",
    ],
  },
]

type HelpFaqState = {
  open: string | null
  exiting: string[]
  opening: "mount" | "instant" | "animate"
}

const without = (list: string[], value: string) =>
  list.filter((other) => other !== value)

const helpFaq = definePrimitive({
  name: "help-faq",
  state: (): HelpFaqState => ({
    open: "arrive",
    exiting: [],
    opening: "mount",
  }),
  api: (context) => {
    const { store } = context
    const show = (value: string, opening: HelpFaqState["opening"]) => {
      const { open, exiting } = store.get()
      if (open === value) {
        store.set({ open: null, exiting: [...exiting, value], opening })
        return
      }
      const rest = without(exiting, value)
      store.set({
        open: value,
        exiting: open ? [...rest, open] : rest,
        opening,
      })
    }
    return {
      toggle: (value: string) => show(value, "animate"),
      reveal: (value: string) => {
        if (store.get().open !== value) {
          show(value, "instant")
        }
      },
      trigger: (value: string) => context.element("trigger", value),
    }
  },
  slots: (slot) => ({
    root: slot({}),
    trigger: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        type: "button",
        id: `${id}-${key}-question`,
        "aria-expanded": String(state.open === key),
        "aria-controls": `${id}-${key}-answer`,
      }),
      press: ({ api, key }) => api.toggle(key),
    }),
    panel: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { id, key }) => ({
        id: `${id}-${key}-answer`,
        role: "region",
        "aria-labelledby": `${id}-${key}-question`,
        ...hiddenAttrs(state.open === key || state.exiting.includes(key), true),
      }),
      bind: (el, { api, key, store }) =>
        bindPanel(el, {
          size: (el, height) => el.style.setProperty("--panel-height", height),
          isOpen: () => store.get().open === key,
          isExiting: () => store.get().exiting.includes(key),
          isFindable: () => true,
          opening: () => store.get().opening,
          reveal: () => api.reveal(key),
          trigger: () => api.trigger(key),
          subscribe: store.subscribe,
          settled: () => {},
          exited: () =>
            store.set({ exiting: without(store.get().exiting, key) }),
        }),
    }),
  }),
})

const parts = createParts(helpFaq, {
  root: "div",
  trigger: "button",
  panel: "div",
})

const HelpFaq = parts.Root

const HelpFaqTrigger = parts.Trigger

const HelpFaqPanel = parts.Panel

function Example() {
  return (
    <HelpFaq>
      {questions.map((item) => (
        <div key={item.value}>
          <h3>
            <HelpFaqTrigger value={item.value}>
              {item.question}
              <ChevronDownIcon aria-hidden="true" />
            </HelpFaqTrigger>
          </h3>
          <HelpFaqPanel value={item.value}>
            <div>
              {item.answer.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </HelpFaqPanel>
        </div>
      ))}
    </HelpFaq>
  )
}

export { Example }
