import * as React from "react"
import {
  announce,
  connectMessage,
  createChange,
  createConnect,
  createRovingFocus,
  css,
  definePrimitive,
  live,
  spatialMove,
  type ConnectDraft,
} from "@ui-sdk/core"
import {
  Mail,
  MessageSquare,
  Package,
  ShoppingBag,
  Star,
  X,
  type LucideIcon,
} from "lucide-react"
import { createParts, usePart, type PartProps } from "@ui-sdk/react/primitive"

const steps: Record<
  string,
  { title: string; detail: string; icon: LucideIcon; x: number; y: number }
> = {
  order: {
    title: "New order",
    detail: "Trigger",
    icon: ShoppingBag,
    x: 50,
    y: 20,
  },
  receipt: {
    title: "Send receipt",
    detail: "Email",
    icon: Mail,
    x: 25,
    y: 128,
  },
  stock: {
    title: "Update stock",
    detail: "Inventory",
    icon: Package,
    x: 75,
    y: 128,
  },
  review: {
    title: "Ask for review",
    detail: "In 3 days",
    icon: Star,
    x: 25,
    y: 236,
  },
  team: {
    title: "Notify team",
    detail: "Chat",
    icon: MessageSquare,
    x: 75,
    y: 236,
  },
}

const stage = { height: 320, step: 60 }

type Wire = { from: string; to: string }

type AutomationState = {
  wires: Wire[]
  focused: string | null
  connecting: ConnectDraft | null
}

const stepOf = (port: string) => port.slice(0, port.indexOf(":"))

function portAt(port: string) {
  const step = steps[stepOf(port)]
  return { x: step.x, y: port.endsWith(":out") ? step.y + stage.step : step.y }
}

function curve(from: { x: number; y: number }, to: { x: number; y: number }) {
  const bend = Math.max(24, Math.abs(to.y - from.y) / 2)
  return `M${from.x},${from.y} C${from.x},${from.y + bend} ${to.x},${to.y - bend} ${to.x},${to.y}`
}

function runsAfter(wires: Wire[], step: string) {
  return wires.find((wire) => wire.to === step)?.from
}

const automation = definePrimitive({
  name: "automation",
  state: (): AutomationState => ({
    wires: [
      { from: "order", to: "receipt" },
      { from: "receipt", to: "review" },
    ],
    focused: null,
    connecting: null,
  }),
  live: ["connecting"],
  api: (context) => {
    const { store } = context
    const change = createChange(context)
    const byLayout = spatialMove({
      rect: (_el, key) => {
        const { x, y } = steps[key]
        return { left: x, right: x, top: y, bottom: y }
      },
    })
    const roving = createRovingFocus<AutomationState, { value: string }>(
      context,
      {
        slot: "step",
        key: "focused",
        move: (event, item) =>
          byLayout(event, item) ??
          (event.key.startsWith("Arrow") ? item.from.key : undefined),
      }
    )
    const wouldLoop = (from: string, to: string) => {
      const { wires } = store.get()
      for (let at: string | undefined = from; at; at = runsAfter(wires, at)) {
        if (at === to) {
          return true
        }
      }
      return false
    }
    const connect = createConnect<AutomationState>(context, {
      slot: "port",
      draft: "connecting",
      canConnect: (from, to) =>
        from.endsWith(":out") &&
        to.endsWith(":in") &&
        runsAfter(store.get().wires, stepOf(to)) !== stepOf(from) &&
        !wouldLoop(stepOf(from), stepOf(to)),
      point: (clientX, clientY) => {
        const box = context.element("root")!.getBoundingClientRect()
        return {
          x: Math.min(
            100,
            Math.max(0, ((clientX - box.left) / box.width) * 100)
          ),
          y: Math.min(stage.height, Math.max(0, clientY - box.top)),
        }
      },
      label: (port) => steps[stepOf(port)].title,
      message: (message, label) =>
        message.type === "connect"
          ? `${label(message.to)} now runs after ${label(message.from)}.`
          : connectMessage(message, label),
      connect: (from, to, details) => {
        const step = stepOf(to)
        const wires = store.get().wires.filter((wire) => wire.to !== step)
        return change(
          "wires",
          [...wires, { from: stepOf(from), to: step }],
          details
        )
      },
    })
    const unplug = (step: string) => {
      const { wires } = store.get()
      if (!runsAfter(wires, step)) {
        return
      }
      const rest = wires.filter((wire) => wire.to !== step)
      if (change("wires", rest, { reason: "unplug" })) {
        announce(`${steps[step].title} is unplugged.`)
      }
    }
    return {
      roving,
      connect,
      stepKeydown(event: KeyboardEvent, el: HTMLElement, step: string) {
        if (connect.keydown(event)) {
          return
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          connect.start(`${step}:out`)
        } else if (event.key === "Delete" || event.key === "Backspace") {
          event.preventDefault()
          unplug(step)
        } else {
          roving.keydown(event, el)
        }
      },
      stepBlur() {
        if (store.get().connecting?.keyboard) {
          connect.cancel()
        }
      },
      unplugFrom(step: string) {
        unplug(step)
        roving.focus(step)
      },
    }
  },
  slots: (slot) => ({
    root: slot<object, { wires: Wire[] }>({
      state: (state) => ({ wires: state.wires }),
      attrs: () => ({ role: "group", style: "position:relative" }),
    }),
    step: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, part) => {
        const step = steps[part.key]
        const after = runsAfter(state.wires, part.key)
        return {
          role: "button",
          "aria-label": step.title,
          "aria-description": `${
            part.key === "order"
              ? "Starts the automation."
              : after
                ? `Runs after ${steps[after].title}.`
                : "Not connected."
          } Enter connects it to a next step.`,
          "data-detached": part.key !== "order" && !after ? "" : undefined,
          tabindex: part.api.roving.tabIndex(state, part),
          style: css({
            position: "absolute",
            left: `${step.x}%`,
            top: `${step.y}px`,
          }),
        }
      },
      live: live<AutomationState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-connect":
            api.connect.role(state, `${key}:out`) === "source"
              ? "source"
              : api.connect.role(state, `${key}:in`),
        })
      ),
      on: {
        keydown: (event, { el, api, key }) => api.stepKeydown(event, el!, key),
        blur: (_event, { api }) => api.stepBlur(),
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
    port: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (_state, { key }) => ({
        "aria-hidden": "true",
        "data-side": key.endsWith(":out") ? "bottom" : "top",
        style: "touch-action:none",
      }),
      live: live<AutomationState, any, { value: string }>(
        (state, { api, key }) => ({
          "data-connect": api.connect.role(state, key),
        })
      ),
      on: {
        pointerdown: (event, { el, api, key }) => {
          if (key.endsWith(":out")) {
            api.connect.pointerdown(event, key, el!)
          }
        },
      },
    }),
    wire: slot<{ value: string; from: string }>({
      props: { value: "string", from: "string" },
      attrs: (_state, { key, props }) => ({
        d: curve(portAt(`${props.from}:out`), portAt(`${key}:in`)),
      }),
    }),
    draft: slot({
      live: live<AutomationState, any, object>((state) => {
        const draft = state.connecting
        if (!draft) {
          return { d: "" }
        }
        return {
          d: curve(portAt(draft.from), draft.to ? portAt(draft.to) : draft),
        }
      }),
    }),
    unplug: slot<{ value: string; from: string }>({
      props: { value: "string", from: "string" },
      attrs: (_state, { key, props }) => {
        const from = portAt(`${props.from}:out`)
        const to = portAt(`${key}:in`)
        return {
          type: "button",
          "aria-label": `Unplug ${steps[key].title} from ${steps[props.from].title}`,
          style: css({
            position: "absolute",
            left: `${(from.x + to.x) / 2}%`,
            top: `${(from.y + to.y) / 2}px`,
          }),
        }
      },
      press: ({ api, key }) => api.unplugFrom(key),
    }),
  }),
})

const parts = createParts(automation, {
  root: "div",
  step: "div",
  port: "span",
  draft: "path",
})

const Automation = parts.Root

const AutomationStep = parts.Step

const AutomationPort = parts.Port

const AutomationDraft = parts.Draft

function AutomationWire({
  wire,
  ...props
}: { wire: Wire } & PartProps<"path">) {
  return usePart(
    automation,
    "wire",
    { value: wire.to, from: wire.from },
    props,
    "path"
  )
}

function AutomationUnplug({
  wire,
  ...props
}: { wire: Wire } & PartProps<"button">) {
  return usePart(
    automation,
    "unplug",
    { value: wire.to, from: wire.from },
    props,
    "button"
  )
}

function Example() {
  return (
    <Automation aria-label="Order automation">
      {({ wires }) => (
        <>
          <svg
            data-slot="automation-wires"
            viewBox={`0 0 100 ${stage.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {wires.map((wire) => (
              <AutomationWire key={wire.to} wire={wire} />
            ))}
            <AutomationDraft />
          </svg>
          {Object.entries(steps).map(([key, step]) => (
            <AutomationStep key={key} value={key}>
              <span data-slot="automation-icon">
                <step.icon aria-hidden="true" />
              </span>
              <span data-slot="automation-text">
                <strong>{step.title}</strong>
                <span data-slot="hint">{step.detail}</span>
              </span>
              {key !== "order" && <AutomationPort value={`${key}:in`} />}
              <AutomationPort value={`${key}:out`} />
            </AutomationStep>
          ))}
          {wires.map((wire) => (
            <AutomationUnplug key={wire.to} wire={wire}>
              <X aria-hidden="true" />
            </AutomationUnplug>
          ))}
        </>
      )}
    </Automation>
  )
}

export { Example }
