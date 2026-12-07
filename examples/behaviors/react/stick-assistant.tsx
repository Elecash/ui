import * as React from "react"
import {
  createStickToBottom,
  css,
  definePrimitive,
  type StickToBottomState,
} from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { createParts } from "@ui-sdk/react/primitive"
import { ArrowDownIcon } from "lucide-react"

type Message = { from: "You" | "Assistant"; text: string }

const earlier: Message[] = [
  {
    from: "You",
    text: "I'm taking two friends on their first overnight hike next month. Where do I start?",
  },
  {
    from: "Assistant",
    text: "Start with the trail. Pick one that suits the least experienced person in the group: a clear path, five to eight kilometers a day, and water close to camp.",
  },
  {
    from: "You",
    text: "We found a loop around a lake, about fourteen kilometers.",
  },
  {
    from: "Assistant",
    text: "That's a good length for a first trip. Walk the longer stretch on day one, while everyone is fresh, and book the campsite early if it takes reservations.\n\nCheck the forecast the evening before, and tell someone at home where you'll be and when you plan to be back.",
  },
]

const answers = [
  "Pack light, and split the shared gear between the three of you.\n\nFor sleeping, bring a tent, plus a sleeping bag and a mat each. For clothes, a warm layer, a rain jacket, spare socks and a hat. For cooking, a small stove, one pot, a lighter, and a cup and spoon each.\n\nCarry more water than you think you need, about two liters per person for the day, and a filter if there's a stream near camp. Add a headlamp, a first aid kit, sunscreen and a paper map in case a phone runs out.\n\nWeigh each bag before you leave. A good target is under a fifth of the weight of the person carrying it.",
  "Plan simple meals that only need boiling water.\n\nDinner can be couscous or instant noodles with a pouch of beans. Breakfast is oats with dried fruit, and coffee or tea. For the trail, pack nuts, crackers, cheese and something sweet for the last hill.\n\nPortion everything at home into one bag per meal, so nobody has to dig through a backpack in the dark. Bring a little more than you would eat at home, because walking all day makes everyone hungry.\n\nWhatever you carry in, you carry out, so pack a spare bag for rubbish.",
  "Set a pace the whole group can talk at.\n\nIf someone is too out of breath to chat, slow down. Take a short break every hour, drink before you feel thirsty, and eat a snack before the big climb instead of after it.\n\nAgree on a turnaround time before you set off. If you haven't reached camp by then, you head back or stop at the nearest safe spot, no matter how close it feels.\n\nFirst trips go best when everyone finishes with energy to spare and wants to go again.",
]

type AssistantState = StickToBottomState & {
  messages: Message[]
  writing: boolean
}

type AssistantRootState = {
  messages: Message[]
  writing: boolean
  away: boolean
}

const assistant = definePrimitive({
  name: "assistant",
  state: (): AssistantState => ({
    messages: earlier,
    writing: false,
    following: true,
    atBottom: true,
    unseen: false,
  }),
  api: (context) => {
    const { store } = context
    const stick = createStickToBottom({
      onChange: (state) => store.set(state),
    })
    let turn = 0
    let timer: ReturnType<typeof setInterval> | undefined
    context.onDestroy(() => clearInterval(timer))
    return {
      stick,
      ask(question: string) {
        if (!question || store.get().writing) {
          return false
        }
        const words = answers[turn++ % answers.length].split(" ")
        const asked: Message[] = [
          ...store.get().messages,
          { from: "You", text: question },
        ]
        store.set({
          messages: [...asked, { from: "Assistant", text: "" }],
          writing: true,
        })
        stick.scrollToBottom()
        let count = 0
        timer = setInterval(() => {
          count++
          const text = words.slice(0, count).join(" ")
          store.set({
            messages: [...asked, { from: "Assistant", text }],
            writing: count < words.length,
          })
          if (count === words.length) {
            clearInterval(timer)
          }
        }, 70)
        return true
      },
      latest() {
        stick.scrollToBottom()
        context.element("log")?.focus()
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, AssistantRootState>({
      state: (state) => ({
        messages: state.messages,
        writing: state.writing,
        away: !state.following && !state.atBottom,
      }),
    }),
    log: slot({
      attrs: (state) => ({
        role: "log",
        tabindex: "0",
        "aria-busy": state.writing ? "true" : undefined,
        style: css({ overflow: "auto" }),
      }),
      bind: (el, { api }) => api.stick.connect(el),
    }),
    jump: slot({
      attrs: (state) => ({
        type: "button",
        "data-variant": state.unseen ? "solid" : undefined,
      }),
      press: ({ api }) => api.latest(),
    }),
    composer: slot({
      on: {
        submit: (event, { el, api }) => {
          event.preventDefault()
          const field = (el as HTMLFormElement).elements.namedItem(
            "question"
          ) as HTMLInputElement
          if (api.ask(field.value.trim())) {
            field.value = ""
          }
        },
      },
    }),
  }),
})

const parts = createParts(assistant, {
  root: "section",
  log: "div",
  jump: "button",
  composer: "form",
})

const Assistant = parts.Root

const AssistantLog = parts.Log

const AssistantJump = parts.Jump

const AssistantComposer = parts.Composer

function Example() {
  return (
    <Assistant aria-label="Trip assistant">
      {({ messages, writing, away }) => (
        <>
          <div data-slot="assistant-view">
            <AssistantLog aria-label="Conversation">
              {messages.map((message, index) => (
                <div
                  key={index}
                  data-slot="assistant-message"
                  data-from={message.from === "You" ? "you" : undefined}
                  data-writing={
                    writing && index === messages.length - 1 ? "" : undefined
                  }
                >
                  <span data-slot="visually-hidden">{message.from}: </span>
                  {message.text}
                </div>
              ))}
            </AssistantLog>
            {away && (
              <AssistantJump
                aria-label="Jump to latest"
                render={<Button data-size="sm" data-shape="round" />}
              >
                <ArrowDownIcon aria-hidden="true" />
              </AssistantJump>
            )}
          </div>
          <AssistantComposer>
            <Input
              name="question"
              aria-label="Message"
              placeholder="Ask a follow-up"
              defaultValue="What should we pack?"
              autoComplete="off"
              enterKeyHint="send"
            />
            <Button
              type="submit"
              data-variant="solid"
              disabled={writing}
              focusableWhenDisabled
            >
              Send
            </Button>
          </AssistantComposer>
        </>
      )}
    </Assistant>
  )
}

export { Example }
