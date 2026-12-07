import * as React from "react"
import { CheckIcon } from "lucide-react"
import {
  createVirtualizer,
  css,
  definePrimitive,
  type VirtualItem,
} from "@ui-sdk/core"
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { createParts } from "@ui-sdk/react/primitive"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"

type Level = "info" | "warn" | "error"

type Line = {
  id: string
  time: string
  level: Level
  message: string
  trace: string[]
}

const routes = ["/orders", "/cart", "/invoices", "/search", "/profile"]

const notes = [
  "Cache warmed with 4,096 keys from the product catalog.",
  "Deployed build 7f3a2c to three regions. Health checks passed in every region after 41 seconds, and traffic moved over without dropped requests.",
  "Connected to the read replica.",
  "Nightly export finished: 18,240 rows written to the reports bucket.",
  "Scheduled 12 reminder emails for tomorrow morning.",
]

const warnings = [
  "Slow query on orders took 1,840ms. Add an index on customer_id and created_at to speed up the order history page.",
  "Retrying job after a timeout talking to the payments service (attempt 2 of 5).",
  "Memory at 82% of the worker's limit.",
  "Rate limit almost reached for the search endpoint: 940 of 1,000 requests this minute.",
]

const errors = [
  {
    message: "Could not apply discount: cannot read properties of undefined.",
    trace: [
      "at applyDiscount (cart/discount.ts:42:17)",
      "at checkout (cart/checkout.ts:118:9)",
      "at run (queue/worker.ts:64:5)",
    ],
  },
  {
    message:
      "Payment request failed after 5 attempts. The order stays pending until someone retries it from the dashboard.",
    trace: [
      "at charge (billing/payments.ts:203:11)",
      "at settle (billing/invoice.ts:77:3)",
    ],
  },
]

const clock = (seconds: number) =>
  new Date(Date.UTC(2026, 0, 1, 9) + seconds * 1000).toISOString().slice(11, 19)

const lines: Line[] = Array.from({ length: 5000 }, (_, index) => {
  const time = clock(index * 4 + (index % 3))
  const id = `line-${index}`
  if (index % 37 === 19) {
    const { message, trace } = errors[index % errors.length]
    return { id, time, level: "error", message, trace }
  }
  if (index % 11 === 6) {
    return {
      id,
      time,
      level: "warn",
      message: warnings[index % warnings.length],
      trace: [],
    }
  }
  const message =
    index % 3 === 0
      ? notes[index % notes.length]
      : `GET ${routes[index % routes.length]}/${1000 + index} 200 in ${12 + ((index * 17) % 180)}ms`
  return { id, time, level: "info", message, trace: [] }
})

const blank: Line = { id: "", time: "", level: "info", message: "", trace: [] }

const levelNames = { info: "Info", warn: "Warn", error: "Error" }

type Filter = "all" | "warn" | "error"

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "warn", label: "Warnings" },
  { value: "error", label: "Errors" },
]

const pick = (filter: Filter) =>
  filter === "all" ? lines : lines.filter((line) => line.level === filter)

type LogviewOptions = { filter?: Filter; wrap?: boolean }

type LogviewState = {
  items: VirtualItem[]
  size: number
  count: number
  wrap: boolean
}

const headerHeight = 28

const rowHeight = 29

const traceHeight = 16

const logview = definePrimitive({
  name: "logview",
  options: { filter: "string", wrap: "boolean" },
  state: (options: LogviewOptions): LogviewState => ({
    items: [],
    size: 0,
    count: pick(options.filter ?? "all").length,
    wrap: options.wrap ?? true,
  }),
  sync: (options) => ({ wrap: options.wrap ?? true }),
  api: (context) => {
    const { store } = context
    let filter = context.options().filter ?? "all"
    let wrap = context.options().wrap ?? true
    let shown = pick(filter)
    const virtual = createVirtualizer({
      count: () => shown.length,
      key: (index) => shown[index]?.id ?? String(index),
      estimate: (index) =>
        wrap ? rowHeight + traceHeight * shown[index].trace.length : rowHeight,
      overscan: 6,
      scrollMargin: headerHeight,
    })
    context.onDestroy(
      virtual.subscribe(() =>
        store.set({ items: virtual.items(), size: virtual.size() })
      )
    )
    context.onOptions((options) => {
      const nextFilter = options.filter ?? "all"
      const nextWrap = options.wrap ?? true
      if (nextFilter !== filter) {
        filter = nextFilter
        shown = pick(filter)
        store.set({ count: shown.length })
        context.element("scroller")?.scrollTo({ top: 0 })
        virtual.refresh()
      }
      if (nextWrap !== wrap) {
        wrap = nextWrap
        const top = context.element("scroller")?.scrollTop ?? 0
        const first = virtual
          .items()
          .find((item) => item.start + item.size > top)
        virtual.reset()
        if (first) {
          requestAnimationFrame(() =>
            virtual.scrollToIndex(first.index, { align: "start" })
          )
        }
      }
    })
    return { virtual, line: (index: number) => shown[index] }
  },
  slots: (slot) => ({
    root: slot<object, { items: VirtualItem[] }>({
      state: (state) => ({ items: state.items }),
    }),
    scroller: slot({
      attrs: () => ({
        role: "region",
        tabindex: "0",
        style: css({ overflow: "auto" }),
      }),
      bind: (el, { api }) => api.virtual.connect(el),
    }),
    body: slot({
      attrs: (state) => ({
        role: "list",
        "data-wrap": state.wrap ? "" : undefined,
        style: css({ position: "relative", height: `${state.size}px` }),
      }),
    }),
    line: slot<{ value: string; index: number; start: number }, Line>({
      props: { value: "string", index: "number", start: "number" },
      state: (_state, { api, props }) => api.line(props.index) ?? blank,
      attrs: (state, { api, props }) => ({
        role: "listitem",
        "aria-setsize": String(state.count),
        "aria-posinset": String(props.index + 1),
        "data-level": api.line(props.index)?.level,
        style: css({
          position: "absolute",
          top: "0",
          left: "0",
          right: "0",
          transform: `translateY(${props.start}px)`,
        }),
      }),
      bind: (el, { api, props }) => api.virtual.measure(props.index, el),
    }),
  }),
})

const parts = createParts(logview, {
  root: "div",
  scroller: "div",
  body: "div",
  line: "div",
})

const Logview = parts.Root

const LogviewScroller = parts.Scroller

const LogviewBody = parts.Body

const LogviewLine = parts.Line

function Example() {
  const [filter, setFilter] = React.useState<Filter>("all")
  const [wrap, setWrap] = React.useState(true)
  return (
    <Logview filter={filter} wrap={wrap}>
      {({ items }) => (
        <>
          <div data-slot="controls">
            <SegmentedControl
              aria-label="Show"
              value={filter}
              onValueChange={(next) => next && setFilter(next as Filter)}
            >
              <SegmentedControlIndicator />
              {filters.map(({ value, label }) => (
                <SegmentedControlItem key={value} value={value}>
                  {label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <label data-slot="label">
              <Checkbox
                checked={wrap}
                onCheckedChange={(next) => setWrap(next === true)}
              >
                <CheckboxIndicator>
                  <CheckIcon aria-hidden="true" />
                </CheckboxIndicator>
              </Checkbox>
              Wrap Lines
            </label>
          </div>
          <LogviewScroller aria-label="Server log">
            <div data-slot="logview-header" aria-hidden="true">
              <span>Time</span>
              <span>Level</span>
              <span>Message</span>
            </div>
            <LogviewBody aria-label="Log lines">
              {items.map((item) => (
                <LogviewLine
                  key={`${item.index}:${item.key}`}
                  value={item.key}
                  index={item.index}
                  start={item.start}
                >
                  {({ time, level, message, trace }) => (
                    <>
                      <time data-slot="logview-time">{time}</time>
                      <span data-slot="logview-level">{levelNames[level]}</span>
                      <span data-slot="logview-message">
                        {message}
                        {trace.map((frame) => (
                          <span key={frame} data-slot="logview-trace">
                            {frame}
                          </span>
                        ))}
                      </span>
                    </>
                  )}
                </LogviewLine>
              ))}
            </LogviewBody>
          </LogviewScroller>
        </>
      )}
    </Logview>
  )
}

export {
  Example,
  logview,
  Logview,
  LogviewBody,
  LogviewLine,
  LogviewScroller,
  type LogviewOptions,
  type LogviewState,
}
