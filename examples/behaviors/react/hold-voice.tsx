import * as React from "react"
import { announce, bindHold, definePrimitive } from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { MicIcon } from "lucide-react"

type Message = { from: string } & ({ text: string } | { seconds: number })

const earlier: Message[] = [
  { from: "Maya", text: "Are we still on for Saturday?" },
  { from: "You", text: "Yes! I can bring dessert." },
  { from: "Maya", text: "Perfect. Do you remember the way here?" },
]

const limit = 15

const hints = {
  idle: "Hold the microphone to record.",
  early: "Keep holding to record.",
  recording: "Release to send. Escape cancels.",
  full: "Time's up. Release to send.",
  canceled: "Recording discarded.",
}

type VoiceChatState = {
  messages: Message[]
  status: keyof typeof hints
  seconds: number
}

function clock(seconds: number) {
  return `0:${String(seconds).padStart(2, "0")}`
}

const voiceChat = definePrimitive({
  name: "voice-chat",
  state: (): VoiceChatState => ({
    messages: earlier,
    status: "idle",
    seconds: 0,
  }),
  api: ({ store }) => ({
    record(count: number) {
      const seconds = count - 1
      store.set({ status: seconds < limit ? "recording" : "full", seconds })
      if (count === 1) {
        announce("Recording.")
      }
      return seconds < limit
    },
    finish(canceled: boolean) {
      const { messages, seconds } = store.get()
      if (canceled) {
        store.set({ status: "canceled" })
        announce(hints.canceled)
      } else {
        store.set({
          status: "idle",
          messages: [
            ...messages,
            { from: "You", seconds: Math.max(seconds, 1) },
          ],
        })
      }
    },
    remind() {
      store.set({ status: "early" })
      announce(hints.early)
    },
    send(text: string) {
      store.set({
        status: "idle",
        messages: [...store.get().messages, { from: "You", text }],
      })
    },
  }),
  slots: (slot) => ({
    root: slot<object, VoiceChatState>({
      state: (state) => ({
        messages: state.messages,
        status: state.status,
        seconds: state.seconds,
      }),
    }),
    composer: slot({
      on: {
        submit: (event, { el, api }) => {
          event.preventDefault()
          const form = el as HTMLFormElement
          const text = new FormData(form).get("message") as string
          if (text.trim()) {
            api.send(text.trim())
            form.reset()
          }
        },
      },
    }),
    record: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.remind(),
      bind: (el, { api, store }) =>
        bindHold(el, {
          delay: 300,
          repeat: 1000,
          tolerance: 24,
          onPress: () => store.set({ status: "idle" }),
          onHold: ({ count }) => api.record(count),
          onEnd: ({ held, canceled }) => {
            if (held) {
              api.finish(canceled)
            }
          },
        }),
    }),
  }),
})

const parts = createParts(voiceChat, {
  root: "section",
  composer: "form",
  record: "button",
})

const VoiceChat = parts.Root

const VoiceChatComposer = parts.Composer

const VoiceChatRecord = parts.Record

function Example() {
  const hint = React.useId()
  return (
    <VoiceChat aria-label="Chat with Maya">
      {({ messages, status, seconds }) => {
        const recording = status === "recording" || status === "full"
        return (
          <>
            <header>
              <span data-slot="initials">M</span>
              <strong>Maya</strong>
            </header>
            <div
              role="log"
              aria-label="Messages"
              tabIndex={0}
              data-slot="voice-chat-log"
            >
              <ol>
                {messages.map((message, index) => (
                  <li
                    key={index}
                    data-variant={message.from === "You" ? "sent" : "received"}
                  >
                    <span data-slot="visually-hidden">{message.from}:</span>
                    {"text" in message ? (
                      message.text
                    ) : (
                      <>
                        <MicIcon aria-hidden="true" />
                        <span data-slot="visually-hidden">Voice message</span>
                        <span
                          data-slot="voice-chat-wave"
                          style={
                            {
                              "--seconds": message.seconds,
                            } as React.CSSProperties
                          }
                        />
                        {clock(message.seconds)}
                      </>
                    )}
                  </li>
                ))}
              </ol>
            </div>
            <VoiceChatComposer>
              <input
                name="message"
                aria-label="Message"
                placeholder="Message"
                autoComplete="off"
                hidden={recording}
              />
              {recording && (
                <p data-slot="voice-chat-recording">
                  Recording
                  <span>{clock(seconds)}</span>
                </p>
              )}
              <VoiceChatRecord
                aria-label="Record voice message"
                aria-describedby={hint}
              >
                <MicIcon aria-hidden="true" />
              </VoiceChatRecord>
            </VoiceChatComposer>
            <p id={hint} data-slot="hint">
              {hints[status]}
            </p>
          </>
        )
      }}
    </VoiceChat>
  )
}

export { Example }
