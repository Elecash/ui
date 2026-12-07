import * as React from "react"
import { WifiIcon, WifiOffIcon } from "lucide-react"
import { animateIn, animateOut, announce, definePrimitive } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"

const messages = [
  { from: "Maya", subject: "Lunch on Friday?", time: "9:41" },
  { from: "Noor", subject: "Photos from the trip", time: "8:15" },
  { from: "Sam", subject: "Garden club schedule", time: "Tue" },
  { from: "Priya", subject: "Book club picks", time: "Mon" },
  { from: "Alex", subject: "Thanks for the help", time: "Sun" },
]

type ConnectionState = {
  online: boolean
  banner: "offline" | "online" | null
  leaving: boolean
}

const connection = definePrimitive({
  name: "connection",
  state: (): ConnectionState => ({
    online: true,
    banner: null,
    leaving: false,
  }),
  api: (context) => {
    const { store } = context
    let timer: ReturnType<typeof setTimeout> | undefined
    return {
      toggle() {
        clearTimeout(timer)
        if (store.get().online) {
          store.set({ online: false, banner: "offline", leaving: false })
          announce("You're offline.")
          return
        }
        store.set({ online: true, banner: "online" })
        announce("Back online.")
        timer = setTimeout(() => store.set({ leaving: true }), 2000)
      },
      remove: () => store.set({ banner: null }),
    }
  },
  slots: (slot) => ({
    root: slot<object, Pick<ConnectionState, "online" | "banner">>({
      state: (state) => ({ online: state.online, banner: state.banner }),
    }),
    toggle: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.toggle(),
    }),
    banner: slot({
      present: (state) => state.banner !== null,
      attrs: (state) => ({ "data-tone": state.banner ?? undefined }),
      bind: (el, { api, store }) => {
        let leaving = store.get().leaving
        let stop = animateIn(el)
        const unsubscribe = store.subscribe(() => {
          if (store.get().leaving === leaving) {
            return
          }
          leaving = store.get().leaving
          stop()
          stop = leaving ? animateOut(el, api.remove) : animateIn(el)
        })
        return () => {
          unsubscribe()
          stop()
        }
      },
    }),
  }),
})

const parts = createParts(connection, {
  root: "div",
  toggle: "button",
  banner: "div",
})

const Connection = parts.Root

const ConnectionToggle = parts.Toggle

const ConnectionBanner = parts.Banner

function Example() {
  return (
    <Connection>
      {({ online, banner }) => (
        <>
          <div data-slot="controls">
            <ConnectionToggle render={<Button data-size="sm" />}>
              {online ? "Go Offline" : "Go Online"}
            </ConnectionToggle>
          </div>
          <div data-slot="connection-app">
            <h3>Inbox</h3>
            <ConnectionBanner>
              <div data-slot="connection-bar">
                {banner === "online" ? (
                  <>
                    <WifiIcon aria-hidden="true" />
                    <span>Back online.</span>
                  </>
                ) : (
                  <>
                    <WifiOffIcon aria-hidden="true" />
                    <span>
                      You're offline. Changes will sync when you reconnect.
                    </span>
                  </>
                )}
              </div>
            </ConnectionBanner>
            <ul aria-label="Messages">
              {messages.map(({ from, subject, time }) => (
                <li key={from}>
                  <strong>{from}</strong>
                  <span>{subject}</span>
                  <span data-slot="hint">{time}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </Connection>
  )
}

export { Example }
