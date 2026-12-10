import { dev } from "#dev"
import { checkName } from "#name-check"
import { orientationOf } from "../../foundation/focus/collection"
import { createRovingFocus } from "../../foundation/focus/roving-focus"
import { idPart } from "../../foundation/kernel/attrs"
import {
  flagWhileBound,
  keyWhileBound,
} from "../../foundation/kernel/bound-keys"
import { createController } from "../../foundation/kernel/controller"
import { deriveFromOptions } from "../../foundation/kernel/derive"
import type {
  ChangeDetails,
  ChangeOptions,
} from "../../foundation/kernel/details"
import { createChange } from "../../foundation/kernel/input-source"
import { onProps } from "../../foundation/kernel/part"
import { definePrimitive } from "../../foundation/kernel/primitive"
import type {
  Named,
  PrimitiveContext,
  PrimitiveOptions,
  WithGeneric,
} from "../../foundation/kernel/primitive-types"
import { hiddenAttrs } from "../../foundation/motion/panel"
import type { StepperGeneric } from "./stepper-generic"

/**
 * Why the current step changed: a step was pressed, the next or previous
 * button was pressed, the current step left the page, or a controller or
 * `api` call changed it.
 * @experimental
 */
type StepperValueChangeReason =
  "item-press" | "next-press" | "previous-press" | "item-removed" | "imperative"

/**
 * Options for every write method on a controller.
 * @experimental
 */
type StepperChangeOptions = ChangeOptions<StepperValueChangeReason>

/**
 * Moves a stepper from outside it: a form's submit handler, a keyboard
 * shortcut or a test. Pass it as the `controller` option.
 * @experimental
 */
function createStepperController<T extends string = string>() {
  return createController<{
    /** The current step's value, or null before one is chosen, when the first step is current. */
    getValue: () => T | null
    /** Makes a step current, or the first enabled one for null. Disabled steps, steps out of reach in a linear stepper and values that name no step never do. Returns false when it doesn't change. */
    setValue: (value: T | null, options?: StepperChangeOptions) => boolean
    /** Moves to the next enabled step. Returns false at the last one or when canceled. */
    next: (options?: StepperChangeOptions) => boolean
    /** Moves to the previous enabled step. Returns false at the first one or when canceled. */
    previous: (options?: StepperChangeOptions) => boolean
    /** Moves focus to the step that holds the tab stop, the current one unless focus moved. */
    focus: () => void
  }>()
}

/**
 * A controller from `createStepperController()`. Pass it as the `controller`
 * option.
 * @experimental
 */
type StepperController<T extends string = string> = ReturnType<
  typeof createStepperController<T>
>

/**
 * Which way the steps run, which picks the arrow keys that move between them.
 * @experimental
 */
type StepperOrientation = "horizontal" | "vertical"

/**
 * Where a step stands: done, the current one, or still to come.
 * @experimental
 */
type StepperStatus = "complete" | "current" | "upcoming"

/**
 * The options `stepper` takes. A component takes them as props on its root.
 * @experimental
 */
type StepperOptions<T extends string = string> = {
  /** The current step's value. Pass it to control the stepper. `null` makes the first step current. */
  value?: T | null
  /** The step current at first, when uncontrolled. Defaults to the first step, which never calls `onValueChange`. */
  defaultValue?: T | null
  /** Runs when the current step wants to change. `details.reason` says why, and `details.cancel()` stops it. */
  onValueChange?: (
    value: T | null,
    details: ChangeDetails<StepperValueChangeReason>
  ) => void
  /**
   * Which arrow keys move between steps: left and right, or up and down.
   * @defaultValue "horizontal"
   */
  orientation?: StepperOrientation
  /**
   * Whether steps are taken in order. A person can go back to any step, and
   * forward only to the next one, or past steps marked `completed`.
   * @defaultValue true
   */
  linear?: boolean
  /**
   * Whether arrow keys wrap from the last step to the first.
   * @defaultValue true
   */
  loop?: boolean
  /** Moves the stepper from anywhere. Create one with `createStepperController()`. */
  controller?: StepperController<T>
} & PrimitiveOptions

/**
 * The props the `item` slot of `stepper` takes.
 * @experimental
 */
type StepperItemProps = {
  /** Names the step. The current step's value is the stepper's `value`. */
  value: string
  /** Whether the step can't be chosen. Next and previous skip it. */
  disabled?: boolean
  /** Marks a step after the current one as done, which a linear stepper lets people jump past. Steps before the current one are done without it. */
  completed?: boolean
}

/**
 * The props the `panel` slot of `stepper` takes.
 * @experimental
 */
type StepperPanelProps = {
  /** The step whose content this is. It's in the page while that step is current. */
  value: string
  /**
   * Whether the panel stays in the page, hidden, while its step isn't current,
   * so what people typed in it stays.
   * @defaultValue false
   */
  keepMounted?: boolean
}

type PartProps = {
  /** @internal The step's value, from the item it sits in. */
  value?: string
}

/**
 * The state the `root` slot of `stepper` hands `render` functions and
 * state-based class names.
 * @experimental
 */
type StepperState<T extends string = string> = {
  /** The current step's value, or null when the first step is current by default. */
  value: T | null
  /** Which way the steps run. */
  orientation: StepperOrientation
  /** Whether there is an enabled step after the current one. False on the server, where the root renders before its steps: `StepperNext`'s own `disabled` is right from the start. */
  hasNext: boolean
  /** Whether there is an enabled step before the current one. False on the server, like `hasNext`. */
  hasPrevious: boolean
}

/**
 * The state the `list` slot of `stepper` hands `render` functions and
 * state-based class names.
 * @experimental
 */
type StepperListState = {
  /** Which way the steps run. */
  orientation: StepperOrientation
}

/**
 * The state the `item` slot of `stepper` hands `render` functions and
 * state-based class names.
 * @experimental
 */
type StepperItemState = {
  /** Where the step stands. */
  status: StepperStatus
  /** Whether the step can't be chosen now: disabled, or out of reach in a linear stepper. */
  disabled: boolean
  /** Which way the steps run. */
  orientation: StepperOrientation
}
/**
 * The state the `trigger` slot of `stepper` hands `render` functions and
 * state-based class names: its step's.
 * @experimental
 */
type StepperTriggerState = StepperItemState
/**
 * The state the `indicator` slot of `stepper` hands `render` functions and
 * state-based class names: its step's.
 * @experimental
 */
type StepperIndicatorState = StepperItemState
/**
 * The state the `separator` slot of `stepper` hands `render` functions and
 * state-based class names: its step's.
 * @experimental
 */
type StepperSeparatorState = StepperItemState
/**
 * The state the `title` slot of `stepper` hands `render` functions and
 * state-based class names: its step's.
 * @experimental
 */
type StepperTitleState = StepperItemState
/**
 * The state the `description` slot of `stepper` hands `render` functions
 * and state-based class names: its step's.
 * @experimental
 */
type StepperDescriptionState = StepperItemState

/**
 * The state the `panel` slot of `stepper` hands `render` functions and
 * state-based class names.
 * @experimental
 */
type StepperPanelState = {
  /** Which way the steps run. */
  orientation: StepperOrientation
}

/**
 * The state the `next` slot of `stepper` hands `render` functions and
 * state-based class names.
 * @experimental
 */
type StepperNextState = {
  /** Whether there is no enabled step after the current one. */
  disabled: boolean
}

/**
 * The state the `previous` slot of `stepper` hands `render` functions and
 * state-based class names.
 * @experimental
 */
type StepperPreviousState = {
  /** Whether there is no enabled step before the current one. */
  disabled: boolean
}

type State = {
  value: string | null
  orientation: StepperOrientation
  linear: boolean
  stop: string | null
  order: readonly string[]
  titles: readonly string[]
  descriptions: readonly string[]
  // Until the root binds, like on a server, each step has a title.
  bound: boolean
  // Other steps read each step's `completed` and `disabled`, so a change
  // to one has to render them all.
  marks: number
}

const fromOptions = (options: StepperOptions) => ({
  orientation: orientationOf(options.orientation, "horizontal"),
  linear: options.linear ?? true,
})

const partId = (id: string, part: string, key: string) =>
  `${id}-${part}-${idPart(key)}`

const checkPartName =
  (part: string) =>
  (el: HTMLElement, { id }: { id: string }) => {
    queueMicrotask(
      () => el.isConnected && checkName(el, part, { component: "stepper", id })
    )
  }

function stepperApiBody(
  context: PrimitiveContext<StepperOptions, State, string>
) {
  const { store, options, props } = context
  const change = createChange(context)
  const controlled = () => options().value !== undefined

  const itemProps = (key: string) =>
    props<Partial<StepperItemProps>>("item", key)
  const disabled = (key: string) => !!itemProps(key)?.disabled

  // Before triggers bind, like on a server, the steps rendered so far stand
  // in for the order. Parts render in document order, so a step rendering
  // before the current one has rendered comes before it.
  function order(state: State) {
    if (state.order.length) {
      return state.order
    }
    const keys: string[] = []
    for (const part of context.parts()) {
      if (part.slot === "item") {
        keys.push(part.key)
      }
    }
    return keys
  }

  // The step before one that left the page, current until the value moves,
  // like while it's controlled or the change was canceled.
  let standIn: string | null = null

  function currentOf(state: State) {
    const keys = order(state)
    if (
      state.value !== null &&
      (!state.order.length || keys.includes(state.value))
    ) {
      return state.value
    }
    return state.value !== null && standIn !== null && keys.includes(standIn)
      ? standIn
      : (keys[0] ?? null)
  }

  function status(state: State, key: string) {
    const current = currentOf(state)
    if (key === current) {
      return "current" as const
    }
    if (itemProps(key)?.completed) {
      return "complete" as const
    }
    const keys = order(state)
    const now = current === null ? -1 : keys.indexOf(current)
    if (now === -1) {
      return state.order.length ? ("upcoming" as const) : ("complete" as const)
    }
    return keys.indexOf(key) < now
      ? ("complete" as const)
      : ("upcoming" as const)
  }

  // A linear stepper reaches back to any step, and forward to the next one
  // or past steps marked completed.
  function reachable(state: State, key: string) {
    if (disabled(key)) {
      return false
    }
    if (!state.linear) {
      return true
    }
    const keys = order(state)
    const current = currentOf(state)
    const now = current === null ? -1 : keys.indexOf(current)
    if (now === -1) {
      return !state.order.length
    }
    const at = keys.indexOf(key)
    return (
      at <= now + 1 ||
      keys
        .slice(now + 1, at)
        .every((step) => disabled(step) || !!itemProps(step)?.completed)
    )
  }

  function stepFrom(state: State, by: 1 | -1) {
    const keys = order(state)
    const current = currentOf(state)
    for (
      let at = (current === null ? -1 : keys.indexOf(current)) + by;
      at >= 0 && at < keys.length;
      at += by
    ) {
      if (!disabled(keys[at]!)) {
        return keys[at]!
      }
    }
    return null
  }

  const roving = createRovingFocus<State, PartProps>(context, {
    slot: "trigger",
    key: "stop",
    orientation: () => store.get().orientation,
    loop: () => options().loop ?? true,
    remember: false,
    // Steps out of reach stay focusable with `aria-disabled`, like disabled
    // tabs, so people hear the steps ahead.
    disabled: (trigger) => !reachable(store.get(), trigger.key),
    preferred: (trigger) => currentOf(store.get()) === trigger.key,
    claims: (state, trigger) => currentOf(state) === trigger.key,
    onItemsChange: () => {
      const { value, order: before } = store.get()
      const after = roving.items().map((item) => item.key)
      const at = value === null ? -1 : before.indexOf(value)
      if (at !== -1 && !after.includes(value!)) {
        standIn =
          before
            .slice(0, at)
            .reverse()
            .find((key) => after.includes(key) && !disabled(key)) ??
          after.find((key) => !disabled(key)) ??
          null
      }
      store.set({ order: after })
      if (at !== -1 && !after.includes(value!) && !controlled()) {
        change("value", standIn, { reason: "item-removed" })
      }
    },
  })

  function select(
    value: string | null,
    { reason = "imperative", event }: StepperChangeOptions = {}
  ) {
    const state = store.get()
    const keys = order(state)
    if (value === null) {
      value = keys.find((key) => !disabled(key)) ?? null
    }
    if (
      value === null ||
      value === currentOf(state) ||
      (keys.length && !keys.includes(value)) ||
      !reachable(state, value)
    ) {
      return false
    }
    return change("value", value, { reason, event })
  }

  function step(by: 1 | -1, options: StepperChangeOptions = {}) {
    const to = stepFrom(store.get(), by)
    return to !== null && select(to, options)
  }

  // A value from options brings the tab stop in the same pass.
  deriveFromOptions(context, ["stop"], (synced, state) => {
    if (!("value" in synced) || synced.value === state.value) {
      return
    }
    return { stop: currentOf({ ...state, value: synced.value ?? null }) }
  })

  // The tab stop follows the current step, so Tab from a next button lands on it.
  let previous = store.get().value
  store.subscribe(() => {
    const state = store.get()
    if (state.value !== previous) {
      previous = state.value
      const current = currentOf(state)
      if (current !== state.stop) {
        store.set({ stop: current })
      }
    }
  })

  return {
    getValue: () => store.get().value,
    setValue: select,
    next: (options?: StepperChangeOptions) => step(1, options),
    previous: (options?: StepperChangeOptions) => step(-1, options),
    focus: () => roving.focus(),
    internal: {
      roving,
      // A web component's `value` property, set like a controlled value: any
      // step, with no event.
      place: (value: string | null) => store.set({ value }),
      status,
      reachable,
      canStep: (state: State, by: 1 | -1) => stepFrom(state, by) !== null,
      keydown(event: KeyboardEvent, el: HTMLElement) {
        if (!event.defaultPrevented) {
          roving.keydown(event, el)
        }
      },
    },
  }
}

const stepperApi: (...args: Parameters<typeof stepperApiBody>) => StepperApi =
  stepperApiBody

/**
 * `stepper`'s api, which its slots and controller call.
 * Adapters expose it as `api`.
 * @experimental
 */
interface StepperApi extends ReturnType<typeof stepperApiBody> {}

function stepState(state: State, key: string, api: StepperApi) {
  return {
    status: api.internal.status(state, key),
    disabled: !api.internal.reachable(state, key),
    orientation: state.orientation,
  }
}

function stepAttrs(state: State, key: string, api: StepperApi) {
  const status = api.internal.status(state, key)
  return {
    "data-complete": status === "complete" ? "" : undefined,
    "data-current": status === "current" ? "" : undefined,
    "data-upcoming": status === "upcoming" ? "" : undefined,
    "data-disabled": api.internal.reachable(state, key) ? undefined : "",
    "data-orientation": state.orientation,
  }
}

const buttonAttrs = (disabled: boolean) => ({
  type: "button",
  "aria-disabled": disabled ? "true" : undefined,
  "data-disabled": disabled ? "" : undefined,
})

const insideItem = {
  value: { kind: "string", from: "item" },
} as const

const stepperPrimitive = /* @__PURE__ */ definePrimitive({
  name: "stepper",
  options: {
    value: "string",
    defaultValue: "string",
    onValueChange: "callback",
    orientation: "string",
    linear: "boolean",
    loop: "boolean",
    controller: "value",
  },
  state: (options: StepperOptions): State => ({
    ...fromOptions(options),
    value: options.value ?? options.defaultValue ?? null,
    stop: null,
    order: [],
    titles: [],
    descriptions: [],
    bound: false,
    marks: 0,
  }),
  sync: (options) => ({
    ...fromOptions(options),
    ...(options.value === undefined ? {} : { value: options.value }),
  }),
  api: stepperApi,
  slots: (slot) => ({
    root: slot<{}, StepperState>({
      // A group, so the `aria-label` people give the stepper names it.
      role: "group",
      state: (state, { api }) => ({
        value: state.value,
        orientation: state.orientation,
        hasNext: api.internal.canStep(state, 1),
        hasPrevious: api.internal.canStep(state, -1),
      }),
      attrs: (state) => ({
        "data-orientation": state.orientation,
      }),
      bind: (el, { store }) => flagWhileBound(store, "bound"),
    }),

    list: slot<{}, StepperListState>({
      role: "list",
      state: (state) => ({ orientation: state.orientation }),
      attrs: (state) => ({ "data-orientation": state.orientation }),
    }),

    item: slot<StepperItemProps, StepperItemState>({
      role: "listitem",
      props: { value: "string", disabled: "boolean", completed: "boolean" },
      state: (state, { key, api }) => stepState(state, key, api),
      attrs: (state, { key, api }) => stepAttrs(state, key, api),
      // Parts that render on their own, like Solid's, hear another step's
      // `completed` or `disabled` only through the store.
      bind(el, part) {
        const mark = () => `${!!part.props.completed}${!!part.props.disabled}`
        let last = mark()
        return onProps(part, () => {
          if (mark() !== last) {
            last = mark()
            queueMicrotask(() =>
              part.store.set({ marks: part.store.get().marks + 1 })
            )
          }
        })
      },
    }),

    trigger: slot<PartProps, StepperTriggerState>({
      focus: "roving",
      props: insideItem,
      state: (state, { key, api }) => stepState(state, key, api),
      attrs: (state, part) => {
        const { id, key, api } = part
        const current = api.internal.status(state, key) === "current"
        return {
          id: partId(id, "trigger", key),
          type: "button",
          tabindex: api.internal.roving.tabIndex(state, part),
          "aria-current": current ? "step" : undefined,
          "aria-disabled": api.internal.reachable(state, key)
            ? undefined
            : "true",
          "aria-labelledby":
            !state.bound || state.titles.includes(key)
              ? partId(id, "title", key)
              : undefined,
          "aria-describedby": state.descriptions.includes(key)
            ? partId(id, "description", key)
            : undefined,
          ...stepAttrs(state, key, api),
        }
      },
      press({ api, el, key, store }, event) {
        if (!api.internal.reachable(store.get(), key)) {
          return
        }
        // Safari doesn't focus buttons on click, so arrow keys would go nowhere.
        if (el && document.activeElement !== el) {
          el.focus({ preventScroll: true })
        }
        api.setValue(key, { reason: "item-press", event })
      },
      on: {
        keydown: (event, { el, api }) => api.internal.keydown(event, el!),
      },
      bind: (el, part) => part.api.internal.roving.bind(el, part),
    }),

    indicator: slot<PartProps, StepperIndicatorState>({
      props: insideItem,
      state: (state, { key, api }) => stepState(state, key, api),
      attrs: (state, { key, api }) => stepAttrs(state, key, api),
    }),

    separator: slot<PartProps, StepperSeparatorState>({
      props: insideItem,
      state: (state, { key, api }) => stepState(state, key, api),
      attrs: (state, { key, api }) => ({
        "aria-hidden": "true",
        ...stepAttrs(state, key, api),
      }),
    }),

    title: slot<PartProps, StepperTitleState>({
      props: insideItem,
      state: (state, { key, api }) => stepState(state, key, api),
      attrs: (state, { id, key, api }) => ({
        id: partId(id, "title", key),
        ...stepAttrs(state, key, api),
      }),
      bind: (el, { key, store }) => keyWhileBound(store, "titles", key),
    }),

    description: slot<PartProps, StepperDescriptionState>({
      props: insideItem,
      state: (state, { key, api }) => stepState(state, key, api),
      attrs: (state, { id, key, api }) => ({
        id: partId(id, "description", key),
        ...stepAttrs(state, key, api),
      }),
      bind: (el, { key, store }) => keyWhileBound(store, "descriptions", key),
    }),

    panel: slot<StepperPanelProps, StepperPanelState>({
      role: "group",
      props: { value: "string", keepMounted: "boolean" },
      present: (state, { key, props, api }) =>
        !!props.keepMounted || api.internal.status(state, key) === "current",
      state: (state) => ({ orientation: state.orientation }),
      attrs: (state, { id, key, api }) => ({
        id: partId(id, "panel", key),
        ...hiddenAttrs(api.internal.status(state, key) === "current", false),
        "aria-labelledby":
          !state.bound || state.titles.includes(key)
            ? partId(id, "title", key)
            : undefined,
        "data-orientation": state.orientation,
      }),
    }),

    previous: slot<{}, StepperPreviousState>({
      state: (state, { api }) => ({
        disabled: !api.internal.canStep(state, -1),
      }),
      attrs: (state, { api }) => buttonAttrs(!api.internal.canStep(state, -1)),
      press: ({ api }, event) => {
        api.previous({ reason: "previous-press", event })
      },
      bind: dev ? checkPartName("StepperPrevious") : undefined,
    }),

    next: slot<{}, StepperNextState>({
      state: (state, { api }) => ({
        disabled: !api.internal.canStep(state, 1),
      }),
      attrs: (state, { api }) => buttonAttrs(!api.internal.canStep(state, 1)),
      press: ({ api }, event) => {
        api.next({ reason: "next-press", event })
      },
      bind: dev ? checkPartName("StepperNext") : undefined,
    }),
  }),
  // Next and Back name no step, so the agent bridge couldn't ask a marked step
  // before entering it. `setValue` names the step and asks it.
  agent: { actions: ["setValue"] },
})

/**
 * The type of `stepper`.
 * @experimental
 */
interface StepperPrimitive extends WithGeneric<
  Named<typeof stepperPrimitive>,
  StepperGeneric
> {}

/**
 * The stepper primitive, with the slots `root`, `list`, `item`, `trigger`,
 * `indicator`, `separator`, `title`, `description`, `panel`, `previous`,
 * `next`.
 * Render it with an adapter's `createParts`, or compose it inside your own
 * primitive.
 * @experimental
 */
const stepper = stepperPrimitive as StepperPrimitive

export {
  stepper,
  createStepperController,
  type StepperApi,
  type StepperChangeOptions,
  type StepperController,
  type StepperDescriptionState,
  type StepperIndicatorState,
  type StepperItemProps,
  type StepperItemState,
  type StepperListState,
  type StepperNextState,
  type StepperOptions,
  type StepperOrientation,
  type StepperPanelProps,
  type StepperPanelState,
  type StepperPreviousState,
  type StepperPrimitive,
  type StepperSeparatorState,
  type StepperState,
  type StepperStatus,
  type StepperTitleState,
  type StepperTriggerState,
  type StepperValueChangeReason,
}
