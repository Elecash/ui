import * as React from "react"
import { CircleCheckIcon, LinkIcon, SendIcon, XIcon } from "lucide-react"
import { animateIn, animateOut, announce, definePrimitive } from "@ui-sdk/core"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"

const kinds = {
  save: {
    action: "Save",
    icon: CircleCheckIcon,
    title: "Draft saved",
    detail: "Your changes are safe.",
  },
  link: {
    action: "Copy Link",
    icon: LinkIcon,
    title: "Link copied",
    detail: "Anyone with it can view.",
  },
  send: {
    action: "Send Test",
    icon: SendIcon,
    title: "Test email sent",
    detail: "Check your inbox.",
  },
}

type Kind = keyof typeof kinds

type Notice = { key: string; kind: Kind }

type NoticesState = {
  notices: Notice[]
  leaving: string[]
}

const notices = definePrimitive({
  name: "notices",
  state: (): NoticesState => ({ notices: [], leaving: [] }),
  api: (context) => {
    const { store } = context
    const timers = new Map<string, ReturnType<typeof setTimeout>>()
    const holds = new Set<string>()
    let count = 0
    const showing = () => {
      const { notices, leaving } = store.get()
      return notices.filter((notice) => !leaving.includes(notice.key))
    }
    const wait = (key: string) => {
      clearTimeout(timers.get(key))
      timers.set(
        key,
        setTimeout(() => close(key), 5000)
      )
    }
    function close(key: string) {
      clearTimeout(timers.get(key))
      timers.delete(key)
      if (!store.get().leaving.includes(key)) {
        store.set({ leaving: [...store.get().leaving, key] })
      }
    }
    return {
      show(kind: Kind) {
        const key = `notice-${++count}`
        const [oldest, ...rest] = showing()
        if (oldest && rest.length >= 2) {
          close(oldest.key)
        }
        store.set({ notices: [...store.get().notices, { key, kind }] })
        announce(`${kinds[kind].title}.`)
        if (!holds.size) {
          wait(key)
        }
      },
      dismiss(key: string) {
        const toast = context.element("toast", key)
        if (toast?.contains(document.activeElement)) {
          const others = showing()
          const index = others.findIndex((notice) => notice.key === key)
          const next = others[index + 1] ?? others[index - 1]
          const target = next
            ? context.element("close", next.key)
            : context.element("action", others[index].kind)
          target?.focus()
        }
        close(key)
      },
      remove(key: string) {
        const { notices, leaving } = store.get()
        store.set({
          notices: notices.filter((notice) => notice.key !== key),
          leaving: leaving.filter((other) => other !== key),
        })
      },
      hold(reason: string, held: boolean) {
        const wasHeld = holds.size > 0
        if (held) {
          holds.add(reason)
        } else {
          holds.delete(reason)
        }
        if (wasHeld === holds.size > 0) {
          return
        }
        for (const notice of showing()) {
          if (holds.size) {
            clearTimeout(timers.get(notice.key))
          } else {
            wait(notice.key)
          }
        }
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { notices: Notice[] }>({
      state: (state) => ({ notices: state.notices }),
    }),
    action: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.show(key as Kind),
    }),
    stack: slot({
      attrs: () => ({ "aria-label": "Notifications" }),
      on: {
        pointerenter: (_event, { api }) => api.hold("pointer", true),
        pointerleave: (_event, { api }) => api.hold("pointer", false),
        focusin: (_event, { api }) => api.hold("focus", true),
        focusout: (event, { el, api }) => {
          if (!el!.contains(event.relatedTarget as Node | null)) {
            api.hold("focus", false)
          }
        },
      },
    }),
    toast: slot<{ value: string }>({
      props: { value: "string" },
      bind: (el, { api, key, store }) => {
        let stop = animateIn(el)
        const unsubscribe = store.subscribe(() => {
          if (
            store.get().leaving.includes(key) &&
            !el.hasAttribute("data-ending-style")
          ) {
            stop()
            stop = animateOut(el, () => api.remove(key))
          }
        })
        return () => {
          unsubscribe()
          stop()
        }
      },
    }),
    close: slot<{ value: string }>({
      props: { value: "string" },
      attrs: () => ({ type: "button" }),
      press: ({ api, key }) => api.dismiss(key),
    }),
  }),
})

const parts = createParts(notices, {
  root: "div",
  action: "button",
  stack: "ol",
  toast: "li",
  close: "button",
})

const Notices = parts.Root

const NoticesAction = parts.Action

const NoticesStack = parts.Stack

const NoticesToast = parts.Toast

const NoticesClose = parts.Close

function Example() {
  return (
    <Notices>
      {({ notices }) => (
        <>
          <div data-slot="controls">
            {Object.entries(kinds).map(([kind, { action }]) => (
              <NoticesAction
                key={kind}
                value={kind}
                render={<Button data-size="sm" />}
              >
                {action}
              </NoticesAction>
            ))}
          </div>
          <div data-slot="notices-page">
            <h3>Spring newsletter</h3>
            <p data-slot="hint">Draft · Edited by Maya</p>
            <p>
              The garden club is back! Join us on Saturday mornings to plant,
              prune and swap seedlings. Bring gloves, a friend and your favorite
              snack.
            </p>
            <NoticesStack>
              {notices.map(({ key, kind }) => {
                const { icon: Icon, title, detail } = kinds[kind]
                return (
                  <NoticesToast key={key} value={key}>
                    <div data-slot="notices-card">
                      <Icon aria-hidden="true" />
                      <div data-slot="stack">
                        <strong>{title}</strong>
                        <span data-slot="hint">{detail}</span>
                      </div>
                      <NoticesClose value={key} aria-label={`Close ${title}`}>
                        <XIcon aria-hidden="true" />
                      </NoticesClose>
                    </div>
                  </NoticesToast>
                )
              })}
            </NoticesStack>
          </div>
        </>
      )}
    </Notices>
  )
}

export { Example }
