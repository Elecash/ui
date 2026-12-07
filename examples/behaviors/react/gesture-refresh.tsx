import * as React from "react"
import {
  announce,
  bindDrag,
  css,
  definePrimitive,
  dragThreshold,
  live,
} from "@ui-sdk/core"
import { rubberBand, solveSpring } from "@ui-sdk/core/gesture"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import { ArrowDownIcon, LoaderCircleIcon, RotateCwIcon } from "lucide-react"

const updates: Record<string, { name: string; text: string; time: string }> = {
  comment: { name: "Maya", text: "commented on Launch plan", time: "2m" },
  tasks: { name: "Leo", text: "closed 3 tasks in Website", time: "15m" },
  upload: { name: "Priya", text: "uploaded Brand colors.pdf", time: "1h" },
  review: { name: "Sam", text: "moved Onboarding to Review", time: "2h" },
  joined: { name: "Ana", text: "joined the team", time: "3h" },
  sprint: { name: "Kai", text: "renamed Sprint 12", time: "5h" },
  reply: { name: "Noor", text: "replied to your comment", time: "1d" },
  archive: { name: "Tom", text: "archived Old roadmap", time: "1d" },
  assign: { name: "Leo", text: "assigned you Pricing copy", time: "Now" },
  react: { name: "Maya", text: "liked your update", time: "Now" },
  goals: { name: "Sam", text: "shared Q3 goals", time: "Now" },
}

const incoming = [["assign", "react"], ["goals"]]

const ready = 56

const hold = 48

type ActivityState = {
  items: string[]
  fetched: number
  pull: number
  refreshing: boolean
  scrolled: boolean
}

const activity = definePrimitive({
  name: "activity",
  state: (): ActivityState => ({
    items: Object.keys(updates).filter((key) => !incoming.flat().includes(key)),
    fetched: 0,
    pull: 0,
    refreshing: false,
    scrolled: false,
  }),
  live: ["pull"],
  api: (context) => {
    const { store } = context
    let stop: (() => void) | undefined
    let frame = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    context.onDestroy(() => {
      stop?.()
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    })

    function springTo(to: number) {
      cancelAnimationFrame(frame)
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return store.set({ pull: to })
      }
      const spring = solveSpring(0.35, 1, store.get().pull - to, 0)
      const start = performance.now()
      const tick = () => {
        const t = performance.now() - start
        const isDone =
          Math.abs(spring.position(t)) < 0.5 &&
          Math.abs(spring.velocity(t)) < 0.02
        store.set({ pull: isDone ? to : to + spring.position(t) })
        if (!isDone) {
          frame = requestAnimationFrame(tick)
        }
      }
      frame = requestAnimationFrame(tick)
    }

    function refresh() {
      store.set({ refreshing: true })
      springTo(hold)
      timer = setTimeout(() => {
        const { items, fetched } = store.get()
        const fresh = incoming[fetched] ?? []
        store.set({
          items: [...fresh, ...items],
          fetched: fetched + 1,
          refreshing: false,
        })
        announce(
          fresh.length === 0
            ? "You're up to date."
            : `${fresh.length} new ${fresh.length === 1 ? "update" : "updates"}.`
        )
        springTo(0)
      }, 900)
    }

    return {
      refresh: () => !store.get().refreshing && refresh(),
      scroll: (el: HTMLElement) => store.set({ scrolled: el.scrollTop > 0 }),
      pointerdown(event: PointerEvent, el: HTMLElement) {
        if (event.button !== 0 || el.scrollTop > 0 || store.get().pull > 0) {
          return
        }
        stop = bindDrag(el, event, {
          threshold: dragThreshold,
          cancelOnEscape: true,
          onStart: (move) => move.clientY > event.clientY,
          onMove: ({ y }) =>
            store.set({
              pull: rubberBand(y - event.clientY, el.clientHeight),
            }),
          onEnd: (_end, canceled) => {
            stop = undefined
            if (!canceled && store.get().pull >= ready) {
              refresh()
            } else {
              springTo(0)
            }
          },
        })
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { items: string[] }>({
      state: (state) => ({ items: state.items }),
    }),
    scroll: slot({
      attrs: (state) => ({
        role: "region",
        tabindex: "0",
        style: css({
          position: "relative",
          "overflow-y": "auto",
          "overscroll-behavior": "contain",
          "touch-action": state.scrolled ? "pan-y" : "pan-x pan-down",
        }),
      }),
      on: {
        scroll: (_event, { el, api }) => api.scroll(el!),
        pointerdown: (event, { el, api }) => api.pointerdown(event, el!),
      },
    }),
    indicator: slot({
      attrs: (state) => ({
        "aria-hidden": "true",
        "data-refreshing": state.refreshing ? "" : undefined,
      }),
      live: live<ActivityState, any, object>((state) => ({
        "data-ready": state.pull >= ready ? "" : undefined,
        style: css({ "--pull": String(Math.min(state.pull / ready, 1)) }),
      })),
    }),
    list: slot({
      attrs: (state) => ({
        "aria-busy": state.refreshing ? "true" : undefined,
      }),
      live: live<ActivityState, any, object>((state) => ({
        "data-pulling": state.pull > 0 ? "" : undefined,
        style: css({ translate: `0 ${state.pull}px` }),
      })),
    }),
    refresh: slot({
      attrs: () => ({ type: "button" }),
      press: ({ api }) => api.refresh(),
    }),
  }),
})

const parts = createParts(activity, {
  root: "div",
  scroll: "div",
  indicator: "div",
  list: "ul",
  refresh: "button",
})

const Activity = parts.Root

const ActivityScroll = parts.Scroll

const ActivityIndicator = parts.Indicator

const ActivityList = parts.List

const ActivityRefresh = parts.Refresh

function Example() {
  const titleId = React.useId()
  return (
    <Activity>
      {({ items }) => (
        <>
          <header>
            <h3 id={titleId}>Activity</h3>
            <ActivityRefresh
              aria-label="Refresh"
              render={<Button data-size="sm" data-variant="ghost" />}
            >
              <RotateCwIcon aria-hidden="true" />
            </ActivityRefresh>
          </header>
          <ActivityScroll aria-labelledby={titleId}>
            <ActivityIndicator>
              <ArrowDownIcon />
              <LoaderCircleIcon data-slot="spinner" />
              <span data-show="idle">Pull to refresh</span>
              <span data-show="ready">Release to refresh</span>
              <span data-show="refreshing">Refreshing</span>
            </ActivityIndicator>
            <ActivityList>
              {items.map((key) => (
                <li key={key}>
                  <span data-slot="initials">{updates[key].name[0]}</span>
                  <p>
                    <strong>{updates[key].name}</strong> {updates[key].text}
                  </p>
                  <span data-slot="hint">{updates[key].time}</span>
                </li>
              ))}
            </ActivityList>
          </ActivityScroll>
        </>
      )}
    </Activity>
  )
}

export { Example }
