import type {
  Attrs,
  OptionsOf,
  Part,
  PartAttributes,
  Primitive,
  PropSpec,
  PropsOf,
  SlotName,
  StateOf,
  TypesOf,
} from "@ui-sdk/core"
import {
  attrs as partAttrs,
  createListSnapshots,
  followed,
  handlers as partHandlers,
  partState,
  present as isPresent,
  ref,
  schemaOf,
  sameSlotState,
  sameValue,
  selectedKeys,
  subscribe,
  takeOwnId,
  touched,
  writes,
  yieldToAuthor,
  type PrimitiveGeneric,
} from "@ui-sdk/core/renderer"
import {
  dynamic,
  insert,
  isServer,
  MathMLElements,
  spread,
  SVGElements,
  type JSX,
  type ValidComponent,
} from "@solidjs/web"
import {
  $PROXY,
  children,
  createContext,
  createEffect,
  createMemo,
  createRoot,
  createSignal,
  createUniqueId,
  getOwner,
  omit,
  isHydrating,
  isStatic,
  NotReadyError,
  onCleanup,
  onSettled,
  runWithOwner,
  Show,
  untrack,
  useContext,
  type Context,
  type Owner,
} from "solid-js"

// Compound DOM event names to the prop names Solid types. Single-word names
// match `propOf`'s fallback. Solid lowercases whatever follows `on`, so the
// casing only matters for finding the user's handler.
const eventProps: Record<string, string> = {
  beforeinput: "onBeforeInput",
  beforematch: "onBeforeMatch",
  contextmenu: "onContextMenu",
  dblclick: "onDblClick",
  focusin: "onFocusIn",
  focusout: "onFocusOut",
  keydown: "onKeyDown",
  keyup: "onKeyUp",
  mousedown: "onMouseDown",
  pointerdown: "onPointerDown",
  pointerenter: "onPointerEnter",
  pointerleave: "onPointerLeave",
  pointermove: "onPointerMove",
  pointerup: "onPointerUp",
}

const propOf = (type: string) =>
  eventProps[type] ?? `on${type[0].toUpperCase()}${type.slice(1)}`

// Calls a user's event handler prop the way Solid calls one on an element: a
// function with the event, or the bound form, `[handler, data]`, with its data
// first. `extra` follows the event, and what the handler returns comes back,
// so a Button gets its action's Promise.
function callHandler(handler: unknown, event: Event, ...extra: unknown[]) {
  if (Array.isArray(handler)) {
    return handler[0](handler[1], event, ...extra) as unknown
  }
  if (typeof handler === "function") {
    return handler(event, ...extra) as unknown
  }
}

// Boolean attributes core writes as "", which a render function's component
// reads as options.
const booleans = new Set([
  "hidden",
  "disabled",
  "readonly",
  "required",
  "inert",
  "multiple",
])

/**
 * Solid writes `checked` on an input as its live checkedness, again on every
 * spread, which would undo what core writes to a hidden input between
 * renders. Core means the default checkedness, which the server renders and
 * a form reset returns to: `defaultChecked` on the client, like React, and
 * the `checked` attribute on the server, which only knows attributes.
 * Styles become an object, so Solid writes them property by property, as
 * `applyAttrs` does, and an author's own inline styles stay beside them.
 */
function toSolidProps(attrs: Attrs) {
  let needsCopy = false
  for (const name in attrs) {
    if (attrs[name] === undefined || name === "checked" || name === "style") {
      needsCopy = true
      break
    }
  }
  if (!needsCopy) {
    return attrs as Record<string, unknown>
  }
  const props: Record<string, unknown> = {}
  for (const name in attrs) {
    const value = attrs[name]
    if (value === undefined) {
      continue
    }
    if (name === "checked") {
      props[isServer ? "checked" : "defaultChecked"] = true
    } else if (name === "style") {
      props.style = styleObject(value)
    } else {
      props[name] = value
    }
  }
  return props
}

// "position:absolute;--x:1" becomes { position: "absolute", "--x": "1" }.
function styleObject(css: string) {
  const style: Record<string, string> = {}
  for (const declaration of css.split(";")) {
    const index = declaration.indexOf(":")
    if (index > 0) {
      style[declaration.slice(0, index).trim()] = declaration
        .slice(index + 1)
        .trim()
    }
  }
  return style
}

// A user's style, maybe a string or a function of the part's state, under the
// part's own. Replacing it, a tree item's `--tree-level` dropped a virtualized
// row's `top`.
function mergeStyles(user: unknown, part: Record<string, string>) {
  const combine = (style: unknown) => ({
    ...(typeof style === "string"
      ? styleObject(style)
      : (style as Record<string, string> | undefined)),
    ...part,
  })
  return typeof user === "function"
    ? (state: unknown) => combine(user(state))
    : combine(user)
}

// One part's subscription, shared by every scope rendering it. `tick` bumps on
// every change the part hears, `attrsTick` only on those that can reach its
// attributes, since core writes live attributes itself.
type Tracked = {
  part: Part
  props: () => unknown
  primaryUsers: number
  others?: (() => unknown)[]
  owner: () => Owner | null
  tick: () => number
  attrsTick: () => number
  present: (part: Part, from: () => unknown) => boolean
  state: (key: string) => unknown
  follow: (part: Part, from: () => unknown) => void
  onRebind: (rebind: (part: Part) => void) => () => void
  dispose: () => void
}

type Tracker = (name: string, props: () => unknown) => Tracked

// Each instance's tracker, so a part's state, read from the instance,
// shares a part's subscription with `slot()` and `present()`.
const trackers = new WeakMap<object, Tracker>()
// Each instance's reads of what its props deliver, from `usePrimitive`, and
// its primitive's slots.
const deliveries = new WeakMap<
  object,
  {
    track: (part: Part) => void
    slots: Record<string, Record<string, unknown>> | undefined
  }
>()

// Reads a part from its instance, tracking what it reads of the props'
// delivery. The read itself tracks too, so a callback core calls for the part,
// like a `getHref` that reads a signal, renders it again when that signal
// changes. A read its slot doesn't define, like the attributes of a part
// without `attrs`, reads no state and tracks none of the delivery.
function readPart<T>(
  instance: object,
  part: Part,
  defines: "present" | "attrs" | "state",
  read: () => T
) {
  const delivery = deliveries.get(instance)
  const slot = delivery?.slots?.[part.slot]
  if (!slot || slot[defines]) {
    delivery?.track(part)
  }
  return read()
}

// A store changes an object option in place, like `draft.crop.x = 0.3`, and
// hands on the same object. Its fields are read here, which tracks them, and a
// change hands on a copy, so what reads the option sees a new value.
function createStoreObjects() {
  const seen: Record<
    string,
    { from: object; fields: unknown[]; handed: object }
  > = {}
  return <Options extends Record<string, unknown>>(options: Options) => {
    let swapped: Record<string, unknown> | undefined
    for (const key in options) {
      const value = options[key] as Record<string | symbol, unknown>
      if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value) ||
        !value[$PROXY]
      ) {
        continue
      }
      const fields = Object.entries(value).flat()
      const last = seen[key]
      if (!last || last.from !== value) {
        seen[key] = { from: value, fields, handed: value }
        continue
      }
      if (!sameValue(last.fields, fields)) {
        last.fields = fields
        last.handed = { ...value }
      }
      if (last.handed !== value) {
        ;(swapped ??= { ...options })[key] = last.handed
      }
    }
    return (swapped ?? options) as Options
  }
}

// Records with the same values, so a memo that builds a new but equal one
// keeps its readers from running again.
function sameRecord(a: Record<string, unknown>, b: Record<string, unknown>) {
  if (a === b) {
    return true
  }
  let count = 0
  for (const key in a) {
    if (!(key in b) || !sameValue(a[key], b[key])) {
      return false
    }
    count++
  }
  for (const _ in b) {
    count--
  }
  return count === 0
}

// Whether two renders' props hold the same values, with no list of keys made.
function sameProps(a: object, b: object) {
  const one = a as Record<string, unknown>
  const other = b as Record<string, unknown>
  if (one === other) {
    return true
  }
  for (const key in one) {
    if (!Object.is(one[key], other[key])) {
      return false
    }
  }
  for (const key in other) {
    if (!(key in one)) {
      return false
    }
  }
  return true
}

// Records a scope's props accessor on `entry`, and hands ownership to an
// active accessor when the primary scope cleans up. Returns whether none remain.
function claim(entry: Tracked, props: () => unknown) {
  if (props === entry.props) {
    entry.primaryUsers++
  } else {
    ;(entry.others ??= []).push(props)
  }
  return () => {
    if (props === entry.props) {
      if (--entry.primaryUsers > 0) {
        return false
      }
      const next = entry.others?.shift()
      if (!next) {
        return true
      }
      entry.props = next
      entry.primaryUsers = 1
      for (let index = entry.others!.length - 1; index >= 0; index--) {
        if (entry.others![index] === next) {
          entry.others!.splice(index, 1)
          entry.primaryUsers++
        }
      }
      return false
    }
    const index = entry.others?.indexOf(props) ?? -1
    if (index >= 0) {
      entry.others!.splice(index, 1)
    }
    return entry.primaryUsers === 0 && !entry.others?.length
  }
}

// Subscribes a part once for as long as any scope renders it. Parts hang off
// an owner made in the component body so lazy scopes never shift hydration ids.
function createTracker(instance: ReturnType<Primitive>, owner: Owner | null) {
  const entries = new Map<Part, Tracked>()
  return (name: string, props: () => unknown) => {
    const part = untrack(() => instance.part(name, props()))
    let entry = entries.get(part)
    if (!entry) {
      entries.set(
        part,
        (entry = createTracked(instance, owner, part, name, props))
      )
    }
    const current = entry
    const release = claim(current, props)
    if (getOwner()) {
      onCleanup(() => {
        if (!release() || entries.get(part) !== current) {
          return
        }
        current.dispose()
        entries.delete(part)
      })
    }
    return entry
  }
}

function lazyCounter(name: string) {
  let read: (() => number) | undefined
  let write: ((fn: (count: number) => number) => void) | undefined
  return [
    () => {
      if (!read) {
        // Unowned so a dev signal never retains the first reader's scope;
        // `ownedWrite` lets core's listeners write during disposal.
        const [get, set] = runWithOwner(null, () =>
          createSignal(0, { ownedWrite: true, name })
        )!
        read = get
        write = set
      }
      return read()
    },
    () => {
      write?.((count) => count + 1)
    },
  ] as const
}

function createTracked(
  instance: ReturnType<Primitive>,
  owner: Owner | null,
  part: Part,
  name: string,
  props: () => unknown
) {
  // Signals are made when first read: closed parts only read `presence`, and
  // most mounted parts only read `attrsTick`. `presence` is separate so a
  // `Show` stays still when other state changes.
  const [tick, bumpTick] = lazyCounter(`${name} tick`)
  const [attrsTick, bumpAttrsTick] = lazyCounter(`${name} attrs tick`)
  const [presence, bumpPresence] = lazyCounter(`${name} present`)
  let answers: Map<() => unknown, [props: object, shown: boolean]> | undefined
  // Keys the props deliver reach the part through Solid (`usePrimitive`),
  // not from the effect that hands them to the instance.
  const notify = (liveOnly: boolean, delivered: boolean) => {
    if (delivered) {
      return
    }
    if (answers && answers.size > 0) {
      for (const [props, shown] of answers.values()) {
        if (isPresent(subscribed, props) !== shown) {
          answers.clear()
          bumpPresence()
          break
        }
      }
    }
    bumpTick()
    if (!liveOnly) {
      bumpAttrsTick()
    }
  }
  let rebinds: Set<(part: Part) => void> | undefined
  // Subscribed as it's made, so no effect a part: on the server nothing
  // changes, and nothing subscribes.
  let subscribed = part
  let unsubscribe = isServer ? () => {} : subscribe(part, notify)
  // What it selects on, worked out once props that differ ask.
  let selected: string | undefined
  // The props last seen to select what it's subscribed for, or will be.
  let seen = part.props
  let next: { part: Part; selected: string; writes: number } | undefined
  let disposed = false
  const follow = (part: Part, from: () => unknown) => {
    if (isServer || from !== entry.props) {
      return
    }
    const target = next?.part ?? subscribed
    if (part === target && sameProps(part.props, seen)) {
      return
    }
    selected ??= selectedKeys(subscribed, seen)
    const values = selectedKeys(part)
    if (part === target && values === (next?.selected ?? selected)) {
      seen = part.props
      return
    }
    seen = part.props
    const waiting = next !== undefined
    next = { part, selected: values, writes: writes(part.store) }
    if (waiting) {
      return
    }
    whenSettled(() => {
      const taken = next
      next = undefined
      if (
        disposed ||
        !taken ||
        (taken.part === subscribed && taken.selected === selected)
      ) {
        return
      }
      if (taken.part !== subscribed && rebinds) {
        for (const rebind of rebinds) {
          rebind(taken.part)
        }
      }
      subscribed = taken.part
      selected = taken.selected
      unsubscribe()
      unsubscribe = subscribe(taken.part, notify)
      // The part's readers ran in this flush. A change since, like an
      // effect writing state before this one, reaches them now.
      if (writes(taken.part.store) !== taken.writes) {
        notify(false, false)
      }
    })
  }
  // Made when a part first reads its state or another element of it does:
  // most parts never do.
  let scope: Owner | null = null
  let disposeScope: (() => void) | undefined
  const scopeOwner = () => {
    if (!disposeScope) {
      disposeScope = runWithOwner(owner, () =>
        createRoot((dispose) => {
          scope = getOwner()
          return dispose
        })
      )!
    }
    return scope
  }
  let stateReader: ((key: string) => unknown) | undefined
  const entry: Tracked = {
    part,
    props,
    primaryUsers: 0,
    owner: scopeOwner,
    tick,
    attrsTick,
    present(part, from) {
      presence()
      // Every prop is read here, so a prop the answer reads only some of the
      // time is still followed.
      const props = from === noProps ? part.props : { ...part.props }
      const shown = isPresent(part, props)
      ;(answers ??= new Map()).set(from, [props, shown])
      return shown
    },
    state(key) {
      stateReader ??= stateMemos(
        instance,
        name,
        () => entry.props,
        tick,
        scopeOwner,
        follow
      )
      return stateReader(key)
    },
    follow,
    onRebind(rebind) {
      ;(rebinds ??= new Set()).add(rebind)
      return () => rebinds?.delete(rebind)
    },
    dispose() {
      disposed = true
      unsubscribe()
      disposeScope?.()
    },
  }
  return entry
}

// A part's state, one memo per key. Each is made when its key is first read,
// under `owner`, not whatever memo reads it first: most parts never read
// their state.
function stateMemos(
  instance: ReturnType<Primitive>,
  name: string,
  propsOf: () => () => unknown,
  tick: () => number,
  owner: () => Owner | null,
  follow?: Tracked["follow"]
) {
  let all: (() => Record<string, unknown>) | undefined
  let keys: Map<string, () => unknown> | undefined
  return (key: string) => {
    keys ??= new Map()
    let memo = keys.get(key)
    if (!memo) {
      memo = runWithOwner(owner(), () => {
        const read = (all ??= createMemo(
          () => {
            tick()
            const props = propsOf()
            const part = instance.part(name, props() as never)
            follow?.(part, props)
            return readPart(instance, part, "state", () =>
              partState(part, part.props)
            ) as Record<string, unknown>
          },
          { equals: sameSlotState, name: `${name} state` }
        ))
        // A list rebuilt with the same items, like a calendar's weekdays, is the same value.
        return createMemo(() => read()[key], {
          equals: sameSlotState,
          name: `${name} state.${key}`,
        })
      })!
      keys.set(key, memo)
    }
    return memo()
  }
}

// A slot's props: core's attributes, listeners and ref win over the user's,
// except styles, which combine, and a user's `id`. Marked as a proxy, so Solid
// enumerates its keys on every spread instead of tabling them once.
function slotProps(
  user: Record<string, any>,
  own: Record<string, unknown>,
  attrs: () => Record<string, unknown>,
  state?: unknown,
  render = false
) {
  // With the part's state, the props of its element: functions resolve
  // against it, and `render` stays out.
  const element = state !== undefined
  const has = (key: string) =>
    !(element && key === "render") &&
    (key in own || key in untrack(attrs) || key in user)
  const read = (key: string) => {
    if (key in own) {
      return own[key]
    }
    if (key === "id" && user.id != null) {
      return user.id
    }
    if (key === "style" && key in untrack(attrs) && user.style != null) {
      return mergeStyles(user.style, attrs().style as Record<string, string>)
    }
    if (key in untrack(attrs)) {
      const value = attrs()[key]
      return render && value === "" && booleans.has(key) ? true : value
    }
    // A key only the user passed never tracks the attributes.
    return key in user || key === "children" || key === "render"
      ? user[key]
      : attrs()[key]
  }
  const get = element
    ? (key: string) =>
        key === "class" || key === "style"
          ? resolve(read(key), state)
          : key === "children"
            ? resolveChildren(read(key), state)
            : key === "render"
              ? undefined
              : read(key)
    : read
  const proxy: Record<string, any> = new Proxy({} as Record<string, any>, {
    get: (_, key) =>
      typeof key === "string" ? get(key) : key === $PROXY ? proxy : undefined,
    has: (_, key) => (typeof key === "string" ? has(key) : key === $PROXY),
    ownKeys() {
      const keys = new Set<string>(Object.keys(attrs()))
      for (const key in own) {
        keys.add(key)
      }
      for (const key of Reflect.ownKeys(user)) {
        if (typeof key === "string" && !(element && key === "render")) {
          keys.add(key)
        }
      }
      return [...keys]
    },
    getOwnPropertyDescriptor(_, key) {
      if (typeof key !== "string" || !has(key)) {
        return undefined
      }
      return { enumerable: true, configurable: true, get: () => get(key) }
    },
  })
  return proxy
}

const resolve = (value: unknown, state: unknown) =>
  typeof value === "function" ? value(state) : value

// Children that take the part's state are called with it. One that takes
// nothing is a child component's accessor, left to the element's children
// effect: read here, it would rebuild the subtree when a nested popup opened.
const resolveChildren = (value: unknown, state: unknown) =>
  typeof value === "function" && value.length > 0 ? value(state) : value

// Runs `bind` once the flush that made its element has inserted it. Every
// part of a flush shares one pass, unowned, so it runs once, with the flush's
// own effects.
let settling: (() => void)[] | undefined
function whenSettled(bind: () => void) {
  if (settling) {
    settling.push(bind)
    return
  }
  const binds = (settling = [bind])
  runWithOwner(null, () =>
    onSettled(() => {
      settling = undefined
      let failed: unknown
      for (const bind of binds) {
        try {
          bind()
        } catch (error) {
          failed ??= { error }
        }
      }
      if (failed) {
        throw (failed as { error: unknown }).error
      }
    })
  )
}

// What a slot's element takes from its part: its handlers and ref, and a memo
// of its attributes.
function slotParts(
  instance: ReturnType<Primitive>,
  tracked: Tracked,
  name: string,
  props: () => unknown,
  user: Record<string, any>,
  memoize = true
) {
  const partOf = () => instance.part(name, props() as never)
  const first = tracked.part
  // Stable handlers, so the spread never re-attaches them. User handlers
  // run first and can call preventDefault() to skip the built-in behavior.
  const own: Record<string, unknown> = {}
  for (const type in partHandlers(first)) {
    const prop = propOf(type)
    // Untracked, since an event can fire inside another component's body,
    // like one that moves focus, and Solid would blame that body's reads.
    own[prop] = (event: Event) =>
      untrack(() => {
        callHandler(user[prop], event)
        if (!event.defaultPrevented) {
          ;(partHandlers(partOf()) as Record<string, (event: Event) => void>)[
            type
          ]?.(event)
        }
      })
  }
  // Solid runs refs before the element is in the document, and parts measure
  // when they bind, so a disconnected element binds once its flush has inserted
  // it. Solid never calls a ref with null, so the part unbinds when it leaves.
  let element: HTMLElement | null = null
  let attached: HTMLElement | null = null
  let bound = ref(first, { by: "framework", attaches: "all" })
  const attach = (el: HTMLElement) => {
    attached = el
    hand(bound, el)
  }
  // While hydrating, attributes and children render after the ref, and Solid
  // keeps the server's, so a part that reads or writes them from `bind` binds
  // from the microtask after `hydrate()`.
  const settled = (el: HTMLElement) => el.isConnected && !isHydrating()
  const bind = (el: HTMLElement) => {
    element = el
    if (settled(el)) {
      return attach(el)
    }
    whenSettled(() => {
      if (element !== el || attached === el) {
        return
      }
      if (settled(el)) {
        return attach(el)
      }
      // Still outside the document, like in a container inserted later, or
      // still hydrating: wait a task.
      queueMicrotask(() => {
        if (element === el && attached !== el) {
          attach(el)
        }
      })
    })
  }
  // A new key is a new part, which takes over the element.
  const rebind = (part: Part) => {
    // Another element can share the entry for a flush while its own key
    // picks another part, like a new row taking the key a kept row leaves.
    if (untrack(partOf).key !== part.key) {
      return
    }
    const next = ref(part, { by: "framework", attaches: "all" })
    if (next === bound) {
      return
    }
    release(bound, attached)
    bound = next
    if (attached) {
      hand(bound, attached)
    }
  }
  const offRebind = tracked.onRebind(rebind)
  onCleanup(() => {
    offRebind()
    if (attached) {
      release(bound, attached)
    }
    element = attached = null
  })
  const userRef = untrack(() => user.ref)
  own.ref = userRef ? [userRef, bind] : bind
  const computeAttrs = () => {
    tracked.attrsTick()
    const part = partOf()
    tracked.follow(part, props)
    takeOwnId(part, user.id)
    const own = readPart(instance, part, "attrs", () =>
      partAttrs(part, part.props)
    )
    return toSolidProps(
      yieldToAuthor(
        own,
        (name) => user[name] != null,
        (name) => user[name]
      )
    )
  }
  // Computed when the element renders, not when the part's body runs: the
  // server computes memos as they're made, and a part behind a context
  // provider renders later than its siblings' bodies run.
  const attrs = memoize
    ? createMemo(computeAttrs, {
        lazy: isServer,
        equals: sameRecord,
        name: `${name} attrs`,
      })
    : computeAttrs
  return [own, attrs] as const
}

/**
 * What `usePrimitive` returns, and what a component's context holds: one object for the instance's life.
 * @stable
 */
type PrimitiveHandle<P extends Primitive> = {
  /** The primitive it's an instance of. */
  primitive: P
  /** The core instance `usePrimitive` made, with its `get()`, `part()` and `api`. */
  instance: ReturnType<P>
  /** The instance's state now. Reading it doesn't track; parts read theirs from `usePart`. */
  readonly state: TypesOf<P>["state"]
  /** The methods its definition declares, like Tabs' `setValue`. */
  api: TypesOf<P>["api"]
  /** Whether a slot's element should exist. Reading it in a tracking scope, like a `Show` condition, tracks it. */
  present: <S extends SlotName<P>>(
    name: S,
    props?: () => PropsOf<P, S>
  ) => boolean
  /**
   * Props for a slot's element: its attributes, listeners and ref, merged
   * with the user's props, whose handlers run first. Call it in the part's
   * body and spread the result, so the attributes update in place.
   */
  slot: <S extends SlotName<P>>(
    name: S,
    props?: () => PropsOf<P, S>,
    user?: Record<string, any>
  ) => Record<string, any>
}

const noProps = () => ({})

type PartRef = (el: HTMLElement | null) => void

// Two items can trade keys in one flush, like a list reversed in place, so a
// part lets go only of the element this item handed it.
const holders = new WeakMap<PartRef, HTMLElement>()
const hand = (bound: PartRef, el: HTMLElement) => {
  holders.set(bound, el)
  bound(el)
}
const release = (bound: PartRef, el: HTMLElement | null) => {
  if (holders.get(bound) === el) {
    holders.delete(bound)
    bound(null)
  }
}

/**
 * Creates an instance of a primitive for this component, keeps its options
 * current, and destroys it when the component unmounts. Pass the options as a
 * getter, so reactive props stay in sync. Provide the handle to the parts.
 * @stable
 */
function usePrimitive<P extends Primitive>(
  primitive: P,
  options: () => OptionsOf<P>
) {
  // Prefixed so a page using ui-sdk is recognizable from its HTML. Part ids
  // stay unprefixed, since some are keys, like saved resizable layouts.
  const id = `ui-sdk-${createUniqueId()}`
  // Each data list's memo has no owner, so the options memo running again
  // keeps it, and it goes once nothing reads it.
  const snapshot = createListSnapshots(primitive, (compute) =>
    runWithOwner(null, () => createMemo(compute))
  )
  // Made without tracking, the options and what the primitive's first state
  // calls, like an `itemToLabel` that reads a signal: the effect below keeps
  // the options fresh.
  const storeObjects = createStoreObjects()
  let initial: ReturnType<typeof snapshot> | undefined = untrack(() =>
    storeObjects(snapshot({ ...options(), id }))
  )
  const instance = untrack(() => primitive(initial)) as ReturnType<P>
  // Leaving the page settles a pending controller `open()` and detaches the controller.
  onCleanup(() => instance.destroy())
  // The options, made again only when a prop changes to another value.
  const current = createMemo(
    () => storeObjects(snapshot({ ...options(), id })),
    {
      equals: sameRecord,
      name: "options",
    }
  )
  // The instance's state reads what the props deliver, like a controlled
  // `open`, from here: a read sees it in the same flush as the app's own
  // signals, before the effect below hands it over.
  const delivered = instance.follow(() => untrack(current))
  // Made here, not when first needed: Solid reports a computation made later
  // on an ancestor of the code running. The marks get a root of their own,
  // since the state memos under `partsOwner` can be the first to read them.
  const partsOwner = createRoot(() => getOwner())
  const marksOwner = createRoot(() => getOwner())
  // Tracks delivered keys finely via a projection, but waits until a part
  // reads a delivered key so uncontrolled components track only key changes.
  const syncedKeys = createMemo(
    () => {
      current()
      const synced = delivered()
      if (!synced) {
        return ""
      }
      let keys = ""
      for (const key in synced) {
        keys += `${key}\0`
      }
      return keys
    },
    { name: "synced keys" }
  )
  let marks: ((name: string) => void) | undefined
  const getMarks = () => {
    if (marks) {
      return marks
    }
    const created = untrack(() =>
      runWithOwner(marksOwner, () => {
        const keys = new Map<string, ReturnType<typeof createSignal<number>>>()
        let before: ReturnType<typeof current> | undefined
        const sync = createMemo(
          () => {
            const next = current()
            // Nothing has read a name before the first run.
            if (before) {
              touched(delivered(undefined, before), delivered(), (name) => {
                const entry = keys.get(name)
                if (entry) {
                  entry[1]((count) => count + 1)
                }
              })
            }
            before = next
          },
          { name: "delivery marks" }
        )
        return (name: string) => {
          sync()
          let entry = keys.get(name)
          if (!entry) {
            entry = untrack(() =>
              runWithOwner(marksOwner, () =>
                createSignal(0, { ownedWrite: true })
              )
            )!
            keys.set(name, entry)
          }
          entry[0]()
        }
      })
    )!
    marks = created
    return created
  }
  deliveries.set(instance, {
    track(part) {
      if (!untrack(syncedKeys)) {
        syncedKeys()
        return
      }
      const names = followed(part, untrack(delivered)!, part.props)
      if (names.length === 1) {
        syncedKeys()
        return
      }
      const readMark = getMarks()
      for (const name of names) {
        readMark(name)
      }
    },
    slots: primitive.slots as
      Record<string, Record<string, unknown>> | undefined,
  })
  // Keeps callbacks fresh and hands the options to the instance, for its
  // own listeners, from the first change after the ones it was made with.
  // Untracked, since the instance reads a store's items as it takes a new list.
  createEffect(
    current,
    (next) => {
      const made = initial
      initial = undefined
      if (!made || !sameRecord(made as typeof next, next)) {
        untrack(() => instance.setOptions(next))
      }
    },
    { name: "options" }
  )
  const track = createTracker(instance, partsOwner)
  trackers.set(instance, track)
  // Kept for a part outside the provider, like a trigger connected by a
  // controller, with no provider of its own.
  const given = useGiven(primitive)
  if (given) {
    givenAround.set(instance, given)
  }

  const handle: PrimitiveHandle<P> = {
    primitive,
    instance,
    // Read when used, since reading it wakes an asleep instance.
    get api() {
      return instance.api as TypesOf<P>["api"]
    },
    get state() {
      return instance.get() as TypesOf<P>["state"]
    },
    present(name, props = noProps as never) {
      const tracked = track(name, props)
      const part = instance.part(name, props())
      tracked.follow(part, props)
      return readPart(instance, part, "present", () =>
        tracked.present(part, props)
      )
    },
    slot(name, props = noProps as never, user = {}) {
      // The elements the package writes inside a part are given theirs too,
      // by the nearest provider, which may sit inside the root.
      const near = useGiven(primitive) ?? given
      if (near) {
        user = giving!.props(near, name, user)
      }
      const [own, attrs] = slotParts(
        instance,
        track(name, props),
        name,
        props,
        user
      )
      return slotProps(user, own, attrs)
    },
  }
  return handle
}

// A pending controlled input, like an async `open`, suspends the root here.
// Without a scope of its own, Solid makes the component above it again. The
// label keeps Solid's strict read check on in the body, as in any component.
function rootScope<Root extends (props: never) => JSX.Element>(root: Root) {
  const render = root as unknown as (props: unknown) => JSX.Element
  const label = `<${root.name || "Root"}>`
  const scoped = (props: unknown) =>
    createMemo(() => untrack(() => provided(render(props)), label), {
      name: root.name,
    })
  Object.defineProperty(scoped, "name", { value: root.name })
  return scoped as unknown as Root
}

/**
 * A part's state for `render` functions and state-based class names. Each
 * key is a memo, made when it's first read, so a part re-renders for a key
 * only when its value changes: one that never reads `highlighted` never
 * renders for it.
 */
function slotState(
  instance: ReturnType<Primitive>,
  tracked: Tracked,
  name: string,
  props: () => unknown
) {
  let read = tracked.state
  // Another element of the same part reads the state its own props make,
  // like a second value text with its own `maxLabels`.
  if (props !== tracked.props) {
    let owner: Owner | null = null
    const dispose = runWithOwner(tracked.owner(), () =>
      createRoot((dispose) => {
        owner = getOwner()
        return dispose
      })
    )!
    if (getOwner()) {
      onCleanup(dispose)
    }
    read = stateMemos(
      instance,
      name,
      () => props,
      tracked.tick,
      () => owner
    )
  }
  return new Proxy({} as Record<string, unknown>, {
    get: (_, key) => (typeof key === "string" ? read(key) : undefined),
  })
}

/**
 * A custom element for a part: its props, which spread onto an element, and its state.
 * @stable
 */
type RenderProp<State = {}> = (
  props: Record<string, any>,
  state: State
) => JSX.Element

/**
 * Props every part takes: its element's props, `render`, and class names,
 * styles and children that may be functions of the part's state.
 * @stable
 */
type PartProps<Tag extends keyof JSX.IntrinsicElements, State = {}> = Omit<
  JSX.IntrinsicElements[Tag],
  "class" | "style" | "children"
> & {
  /** Class names, or a function of the part's state that returns them. */
  class?: JSX.ClassValue | ((state: State) => JSX.ClassValue)
  /** Styles, or a function of the part's state that returns them. */
  style?:
    | JSX.CSSProperties
    | string
    | ((state: State) => JSX.CSSProperties | string | undefined)
  /** Renders your own element: a function of the props to spread and the part's state. */
  render?: RenderProp<State>
  /** Content, or a function of the part's state that returns it. */
  children?: JSX.Element | ((state: State) => JSX.Element)
}

const elements = new Map<string, (props: Record<string, any>) => JSX.Element>()
function elementOf(tag: string) {
  let element = elements.get(tag)
  if (!element) {
    element = dynamic(() => tag, { static: true })
    elements.set(tag, element)
  }
  return element
}

const namespaces = {
  svg: "http://www.w3.org/2000/svg",
  mathml: "http://www.w3.org/1998/Math/MathML",
}
const skipRender = (key: string) => key === "render"

// The part's element, made here rather than by `<Tag {...props} />`: Solid
// reads the user's props, the part's attributes and its handlers as layers,
// the later over the earlier, with no proxy between.
function createElement(
  tag: string,
  user: Record<string, any>,
  own: Record<string, unknown>,
  attrs: () => Record<string, unknown>,
  state: unknown
) {
  const el = SVGElements.has(tag)
    ? document.createElementNS(namespaces.svg, tag)
    : MathMLElements.has(tag)
      ? document.createElementNS(namespaces.mathml, tag)
      : document.createElement(tag)
  const staticClass = untrack(
    () => isStatic(user, "class") && typeof user.class !== "function"
  )
  const staticStyle = untrack(
    () => isStatic(user, "style") && typeof user.style !== "function"
  )
  const noId = untrack(() => isStatic(user, "id") && user.id == null)
  const noStyle = staticStyle && untrack(() => user.style == null)
  const part =
    noId && noStyle
      ? attrs
      : () => {
          const current = attrs()
          const id = user.id
          const style =
            "style" in current ? resolve(user.style, state) : undefined
          if (id == null && style == null) {
            return current
          }
          const merged = { ...current }
          if (id != null) {
            merged.id = id
          }
          if (style != null) {
            merged.style = mergeStyles(
              style,
              current.style as Record<string, string>
            )
          }
          return merged
        }
  if (staticClass && staticStyle) {
    spread(el, [user, part, own], true, skipRender)
  } else {
    const resolved = () => {
      const { class: classes, style } = user
      const hasClass = typeof classes === "function"
      // `part` merges a user's style with the slot's own, so leave it to `part` there.
      const hasStyle = typeof style === "function" && !("style" in attrs())
      if (!hasClass && !hasStyle) {
        return undefined
      }
      return hasClass && hasStyle
        ? { class: classes(state), style: style(state) }
        : hasClass
          ? { class: classes(state) }
          : { style: style(state) }
    }
    spread(el, [user, resolved, part, own], true, skipRender)
  }
  // Untracked, since asking reads a source that's a function, like a
  // controlled value's, and the component's own scope would run again with it.
  const content = untrack(() =>
    isStatic(user, "children") ? user.children : () => user.children
  )
  if (typeof content === "function") {
    insert(el, () => resolveChildren(user.children, state))
  } else if (content != null) {
    insert(el, content)
  }
  return el as unknown as JSX.Element
}

// The `render` function with its props and state, or the default tag.
function renderElement(
  tag: string,
  user: Record<string, any>,
  own: Record<string, unknown>,
  attrs: () => Record<string, unknown>,
  state: unknown
) {
  const make = (render: unknown) => {
    // Run right away on the server too, like the default tag, so the part
    // claims what it claims, like a toolbar's tab stop, in document order.
    if (typeof render === "function") {
      const props = slotProps(user, own, attrs, state, true)
      return createMemo(() => render(props, state)) as unknown as JSX.Element
    }
    if (
      isServer ||
      isHydrating() ||
      untrack(() => user.is ?? user.xmlns) != null
    ) {
      const Tag = elementOf(tag)
      return <Tag {...slotProps(user, own, attrs, state)} />
    }
    return createElement(tag, user, own, attrs, state)
  }
  // A `render` that can't change needs nothing to follow it. Untracked for the
  // same reason as the children above.
  if (isServer || untrack(() => isStatic(user, "render"))) {
    return make(untrack(() => user.render))
  }
  // The getter reads more than `render`, so the same function keeps its element.
  // Transparent, so these memos take no hydration ids the server didn't.
  const render = createMemo(() => user.render, { transparent: true })
  return createMemo(
    () => {
      const current = render()
      return untrack(() => make(current))
    },
    { transparent: true }
  ) as unknown as JSX.Element
}

// A `render` for a part whose element follows its props, like a link or a
// button: the tag or component `tag` returns.
function renderAs(tag: () => ValidComponent) {
  return (props: Record<string, any>) => {
    const Tag = dynamic(tag)
    return <Tag {...props} />
  }
}

/**
 * Renders a part with no instance behind it, like a trigger outside its
 * component until the component mounts, from a getter of its attributes and
 * state, which follow the props the getter reads.
 */
function renderStatic<State extends object>(
  tag: string,
  view: () => { attrs: Attrs; state: State },
  user: Record<string, any>
) {
  const current = createMemo(view)
  const attrs = createMemo(() => toSolidProps(current().attrs))
  const state = new Proxy({} as State, {
    get: (_, key) => current().state[key as keyof State],
  })
  return renderElement(tag, user, {}, attrs, state)
}

/**
 * A context provider's element, rendered in document order on the server.
 * Solid's provider computes its children lazily, while everything else on
 * the server renders as it's made, so the parts behind a provider would run
 * after the bodies of the siblings that follow it: a toolbar input claimed
 * the tab stop before the toggles in the group ahead of it. Wrap a provider
 * whose parts claim something, like a roving tab stop.
 */
function provided(element: JSX.Element) {
  if (!isServer || typeof element !== "function") {
    return element
  }
  // A pending read keeps the element, so the server reads it once it's ready.
  try {
    return (element as () => unknown)() as JSX.Element
  } catch (error) {
    if (error instanceof NotReadyError) {
      return element
    }
    throw error
  }
}

// Each primitive's parts share one context: the handle, and getters of the
// props of the parts around the one rendering, by slot, for props a nested
// part takes from its parent, like a handle's item `value`.
type Scope = {
  handle: PrimitiveHandle<Primitive>
  around: Record<string, () => Record<string, unknown>>
}
const scopes = new WeakMap<Primitive, Context<Scope | null>>()
function scopeOf(primitive: Primitive) {
  let context = scopes.get(primitive)
  if (!context) {
    scopes.set(primitive, (context = createContext<Scope | null>(null)))
  }
  return context
}

// How parts find and apply what a `PartAttributesProvider` gives, set by its
// module, so a page that never renders one ships none of that code.
type Giving = {
  context: (primitive: Primitive) => Context<PartAttributes | null>
  props: (
    given: PartAttributes,
    slot: string,
    props: Record<string, any>
  ) => Record<string, any>
}
let giving: Giving | undefined
const startGiving = (next: Giving) => void (giving ??= next)
// The function a provider around each root gave, for a part outside it.
const givenAround = new WeakMap<object, PartAttributes>()
const useGiven = (primitive: Primitive) =>
  giving ? useContext(giving.context(primitive)) : null

// A parser function reads an attribute, which only custom elements have.
const kindOf = (spec: PropSpec) =>
  typeof spec === "string"
    ? spec
    : typeof spec === "object"
      ? spec.kind
      : "value"
// Where a prop comes from when it's left out: the slot, and that slot's prop,
// which `"group.id"` names and `"item"` leaves to the prop's own name.
const fromOf = (spec: PropSpec, key: string) => {
  if (typeof spec !== "object") {
    return undefined
  }
  const [slot, prop = key] = spec.from.split(".")
  return { slot, prop }
}

// Each primitive's slots whose props a nested part takes, which provide them to it.
const providers = new WeakMap<Primitive, Set<string>>()
function providersOf(primitive: Primitive) {
  let slots = providers.get(primitive)
  if (!slots) {
    const schema = schemaOf(primitive)
    slots = new Set(
      Object.values(schema.slots).flatMap((props) =>
        Object.entries(props).flatMap(
          ([key, spec]) => fromOf(spec, key)?.slot ?? []
        )
      )
    )
    providers.set(primitive, slots)
  }
  return slots
}

function sharesProps(primitive: Primitive, slot: string) {
  providersOf(primitive).add(slot)
}

// Each primitive's slots with a `"key"` prop, a list item's value, whose
// nested parts take its key as its value.
const keyedSlots = new WeakMap<Primitive, Set<string>>()
function keyedOf(primitive: Primitive) {
  let slots = keyedSlots.get(primitive)
  if (!slots) {
    const schema = schemaOf(primitive)
    slots = new Set(
      Object.entries(schema.slots).flatMap(([slot, props]) =>
        Object.values(props).some((spec) => kindOf(spec) === "key")
          ? [slot]
          : []
      )
    )
    keyedSlots.set(primitive, slots)
  }
  return slots
}

// A list's api, whose items' values key their parts.
type ListApi = { internal: { keyOf: (value: unknown) => string } }

// "tab-icon" is "TabIcon".
const pascal = (name: string) =>
  name.replace(/(^|-)(\w)/g, (_, _dash, char: string) => char.toUpperCase())

// The props `schema` names, read from a component's props: each read tracks,
// so call it from a getter. What's left out stays out.
function pick(props: Record<string, any>, schema: Record<string, PropSpec>) {
  const named: Record<string, unknown> = {}
  for (const key in schema) {
    const value = props[key]
    if (value !== undefined) {
      named[key] = value
    }
  }
  return named
}

function needsState(user: Record<string, any>) {
  return untrack(
    () =>
      !isStatic(user, "render") ||
      typeof user.render === "function" ||
      !isStatic(user, "class") ||
      typeof user.class === "function" ||
      !isStatic(user, "style") ||
      typeof user.style === "function" ||
      !isStatic(user, "children") ||
      typeof user.children === "function"
  )
}

// A part's element with its slot's attributes over `props`, or nothing while
// the slot says it isn't present. A slot that's always present skips the
// check, and the `<Show>` it would take.
function renderSlot(
  owner: PrimitiveHandle<Primitive>,
  slot: string,
  part: () => Record<string, unknown>,
  props: Record<string, any>,
  tag: string
) {
  const { instance } = owner
  const tracked = trackers.get(instance)!(slot, part)
  const element = () => {
    const stateful = isServer || isHydrating() || needsState(props)
    const direct =
      !stateful && untrack(() => props.is == null && props.xmlns == null)
    const [own, attrs] = slotParts(
      instance,
      tracked,
      slot,
      part,
      props,
      !direct
    )
    const state = stateful
      ? slotState(instance, tracked, slot, part)
      : undefined
    return renderElement(tag, props, own, attrs, state)
  }
  const definition = (
    owner.primitive.slots as Record<string, { present?: unknown }> | undefined
  )?.[slot]
  if (definition && !definition.present) {
    return element()
  }
  const present = () => {
    const current = instance.part(slot, part())
    tracked.follow(current, part)
    return readPart(instance, current, "present", () =>
      tracked.present(current, part)
    )
  }
  return <Show when={present()}>{element()}</Show>
}

/**
 * Renders one part of a primitive written by hand: its element, with the
 * slot's attributes and handlers over `props`, updated in place when what it
 * shows changes, or nothing while the slot says it isn't present. `handle` is
 * `usePrimitive`'s, or the primitive, whose nearest instance it uses. Pass the
 * slot's props as a getter, so reactive props stay in sync. Class names,
 * styles and children that are functions of the part's state run again when
 * the keys they read change. Given `usePrimitive`'s handle, it shares the
 * instance with the parts inside it, like `createParts`'s.
 *
 * @example
 * function StarIcon(props: PartProps<"span", StarIconState> & { value: string }) {
 *   const rest = omit(props, "value")
 *   return usePart(rating, "star-icon", () => ({ value: props.value }), rest, "span")
 * }
 * @stable
 */
function usePart<
  P extends Primitive,
  S extends SlotName<P>,
  State extends StateOf<P, S> = StateOf<P, S>,
  T extends Tag = "div",
>(
  handle: P | PrimitiveHandle<P>,
  slot: S,
  part: () => PropsOf<P, S> = noProps as never,
  props: PartProps<T, State> = {} as PartProps<T, State>,
  tag: T = "div" as T
) {
  const primitive: Primitive =
    typeof handle === "function" ? handle : handle.primitive
  const Scope = scopeOf(primitive)
  const scope = useContext(Scope)
  const owner = (typeof handle === "function" ? scope?.handle : handle) as
    PrimitiveHandle<Primitive> | undefined
  if (!owner) {
    throw new Error(
      `The ${slot} part must be used inside its primitive's root.`
    )
  }
  // Inside its root, a part takes the nearest provider above it, like one a
  // toast's own component renders. The root's part and one connected through
  // a controller, the root's.
  const given =
    (owner === scope?.handle && useGiven(primitive)) ||
    givenAround.get(owner.instance)
  if (given) {
    props = giving!.props(given, slot, props) as typeof props
  }
  const slotProps = part as () => Record<string, unknown>
  const provides = providersOf(primitive).has(slot)
  if (owner === scope?.handle && !provides) {
    return renderSlot(owner, slot, slotProps, props, tag)
  }
  // A root written by hand shares its instance with the parts inside it, and
  // a part whose props nested parts take, like an item's value, provides them.
  // Rendered inside the provider, so the parts in it find them, and in
  // document order on the server, so they claim what they claim, like a tab
  // stop, before the parts after it.
  const inherited = owner === scope?.handle ? scope.around : {}
  // The parts inside a keyed item take its key as its value.
  const aroundProps = keyedOf(primitive).has(slot)
    ? () => ({ ...slotProps(), value: slotProps().id })
    : slotProps
  const around = provides ? { ...inherited, [slot]: aroundProps } : inherited
  return provided(
    <Scope value={{ handle: owner, around }}>
      {renderSlot(owner, slot, slotProps, props, tag)}
    </Scope>
  )
}

// Tracks every change a part hears, for a component that reads more than
// the part's presence and state, like where it renders.
function hears<P extends Primitive>(
  handle: PrimitiveHandle<P>,
  name: SlotName<P>,
  props: () => unknown
) {
  trackers.get(handle.instance)!(name, props).tick()
}

// The props of the part of `slot` around the one rendering, as a getter, like
// an option's inside its group. An item's `value` is its key.
function useAround<P extends Primitive>(primitive: P, slot: SlotName<P>) {
  return useContext(scopeOf(primitive))?.around[slot]
}

// The nearest instance of a primitive, or undefined outside its root, like a toggle's group.
function useNearest<P extends Primitive>(primitive: P) {
  return useContext(scopeOf(primitive))?.handle as
    PrimitiveHandle<P> | undefined
}

// The nearest instance of a primitive, for a part written by hand that calls its api.
function useHandle<P extends Primitive>(primitive: P) {
  const handle = useNearest(primitive)
  if (!handle) {
    throw new Error(`A ${primitive.name} part must be used inside its root.`)
  }
  return handle
}

// Shares an instance from `usePrimitive` with the parts inside a root written
// by hand that renders no element of its own, like a dialog's. A root with an
// element shares it through `usePart`.
function providePrimitive<P extends Primitive>(
  handle: PrimitiveHandle<P>,
  children: () => JSX.Element
) {
  const Scope = scopeOf(handle.primitive)
  const scope: Scope = {
    handle: handle as unknown as PrimitiveHandle<Primitive>,
    around: {},
  }
  return provided(<Scope value={scope}>{children()}</Scope>)
}

// "tab-icon" is `TabIcon`.
type Pascal<Name extends string> = Name extends `${infer Head}-${infer Tail}`
  ? `${Capitalize<Head>}${Pascal<Tail>}`
  : Capitalize<Name>

type Tag = keyof JSX.IntrinsicElements

// A part's element props, without the ones its slot or options name.
type ElementProps<T extends Tag, State, Named> = Omit<
  PartProps<T, State>,
  keyof Named
>

// A part's props: what its slot and, for a root, the options name, and its element's.
type Props<Named, State, T extends Tag> = Named & ElementProps<T, State, Named>

type RootSlot<P extends Primitive> = "root" & SlotName<P>

// A slot type core leaves as `any`, like a slot made without type
// parameters, is nothing a part's props or state must name.
type Known<X> = 0 extends 1 & X ? {} : X

// A slot's props as a part takes them. Its `id` is the element's, which the
// slot reads only when its schema names it.
type NamedProps<P extends Primitive, S extends SlotName<P>> = Omit<
  Known<PropsOf<P, S>>,
  "id"
>

// A generic primitive's types for parameters `T` and `U`, or the primitive's own without one.
type GenericOf<P> = P extends { generic?: infer G extends PrimitiveGeneric }
  ? G
  : never
type Applied<G, T, U> = G & { T: T; U: U }
type DefaultOf<G extends PrimitiveGeneric, K extends "T" | "U"> = G extends {
  defaults: Record<K, infer D>
}
  ? D & G[K]
  : G[K]
// A generic's options never include `id`, and an `Omit` there would stop TypeScript inferring its parameters.
// A primitive without parameters (`never`) gets its own types.
type OptionsIn<P extends Primitive, A> = [A] extends [never]
  ? OptionsOf<P>
  : A extends { options: infer O }
    ? O
    : OptionsOf<P>
type StateIn<P extends Primitive, S extends SlotName<P>, A> = [A] extends [
  never,
]
  ? Known<StateOf<P, S>>
  : A extends { state: Record<S, infer State> }
    ? State
    : Known<StateOf<P, S>>
type PropsIn<P extends Primitive, S extends SlotName<P>, A> = [A] extends [
  never,
]
  ? NamedProps<P, S>
  : A extends { props: Record<S, infer Named> }
    ? Named
    : NamedProps<P, S>

// The root's component: generic over the primitive's parameters when it has them.
type RootOf<P extends Primitive, T extends Tag | undefined> = [
  GenericOf<P>,
] extends [never]
  ? (props: RootPropsIn<P, never, T>) => JSX.Element
  : <
      A extends GenericOf<P>["T"] = DefaultOf<GenericOf<P>, "T">,
      B extends GenericOf<P>["U"] = DefaultOf<GenericOf<P>, "U">,
    >(
      props: GenericRootProps<P, Applied<GenericOf<P>, A, B>, T>
    ) => JSX.Element
// Indexed, not matched with a conditional, so TypeScript infers the parameters from the props.
type GenericRootProps<
  P extends Primitive,
  A extends PrimitiveGeneric,
  T extends Tag | undefined,
> = T extends Tag
  ? Props<
      A["options"] & NamedProps<P, RootSlot<P>>,
      StateIn<P, RootSlot<P>, A>,
      T
    >
  : A["options"] & { children?: JSX.Element }
type RootPropsIn<
  P extends Primitive,
  A,
  T extends Tag | undefined,
> = T extends Tag
  ? Props<
      OptionsIn<P, A> & PropsIn<P, RootSlot<P>, A>,
      StateIn<P, RootSlot<P>, A>,
      T
    >
  : OptionsIn<P, A> & { children?: JSX.Element }

// A part's component: generic when the primitive's parameters reach its props or state.
type PartOf<P extends Primitive, S extends SlotName<P>, T extends Tag> = [
  GenericOf<P>,
] extends [never]
  ? PartComponent<P, S, T>
  : GenericOf<P> extends { props: Record<S, unknown> }
    ? GenericPartComponent<P, S, T>
    : PartComponent<P, S, T>

// Interfaces, so declaration files name a part's type instead of spelling out
// every prop of its element at each part.
/**
 * A part's component, from `createParts`: the props of slot `S` of primitive
 * `P` rendered as a `T`.
 * @stable
 */
interface PartComponent<
  P extends Primitive,
  S extends SlotName<P>,
  T extends Tag,
> {
  (
    props: Props<
      NamedProps<P, S>,
      [GenericOf<P>] extends [never]
        ? Known<StateOf<P, S>>
        : StateIn<P, S, GenericOf<P>>,
      T
    >
  ): JSX.Element
}

/**
 * A part's component whose props take the primitive's type parameter, like an
 * item's `value`, from `createParts`.
 * @stable
 */
interface GenericPartComponent<
  P extends Primitive,
  S extends SlotName<P>,
  T extends Tag,
> {
  <A extends GenericOf<P>["T"] = DefaultOf<GenericOf<P>, "T">>(
    props: Props<
      (Applied<GenericOf<P>, A, unknown>["props"] & Record<S, unknown>)[S],
      StateIn<P, S, Applied<GenericOf<P>, A, unknown>>,
      T
    >
  ): JSX.Element
}

/**
 * The components `createParts` makes: `Root`, and one per tagged slot, named in Pascal case.
 * @stable
 */
type Parts<P extends Primitive, Tags extends { [S in SlotName<P>]?: Tag }> = {
  Root: RootOf<P, Tags extends { root: Tag } ? Tags["root"] : undefined>
} & {
  [
    S in keyof TypesOf<P>["slots"] as S extends Exclude<keyof Tags, "root"> &
      string
      ? Pascal<S>
      : never
  ]: PartOf<P, S & SlotName<P>, NonNullable<Tags[S & keyof Tags]> & Tag>
}

/**
 * Every part of a primitive as a component, typed from it. `Root` makes the
 * instance from the primitive's options and shares it with the parts inside
 * it. Each slot named in `tags` becomes a component that renders that tag,
 * named in Pascal case, like `TabIcon` for `tab-icon`. Without a `root` tag,
 * `Root` renders only its children. Every part takes `render`, and
 * class names, styles and children that may be functions of its state.
 *
 * @example
 * const { Root: Playlist, Track: PlaylistTrack } = createParts(playlist, { root: "ul", track: "li" })
 * @stable
 */
function createParts<
  P extends Primitive,
  Tags extends { [S in SlotName<P>]?: Tag },
>(primitive: P, tags: Tags) {
  const schema = schemaOf(primitive)
  const Scope = scopeOf(primitive)
  const name = pascal(primitive.name)
  const parts: Record<string, (props: Record<string, any>) => JSX.Element> = {}

  const rootTag = (tags as Record<string, Tag>).root
  const rootProps = schema.slots.root ?? {}
  const hasRootProps = Object.keys(rootProps).length > 0
  const rootOmit = new Set([
    ...Object.keys(schema.options),
    ...Object.keys(rootProps),
  ])
  parts.Root = rootScope((props) => {
    const handle = usePrimitive(
      primitive,
      () => pick(props, schema.options) as OptionsOf<P>
    )
    if (rootTag) {
      const rest = omit(props, (key) => rootOmit.has(key))
      return usePart(
        handle,
        "root" as never,
        (hasRootProps ? () => pick(props, rootProps) : noProps) as never,
        rest,
        rootTag
      )
    }
    return providePrimitive(handle, () => props.children)
  })

  for (const [slot, tag] of Object.entries(tags as Record<string, Tag>)) {
    if (slot === "root") {
      continue
    }
    const propsSchema = schema.slots[slot] ?? {}
    const schemaKeys = Object.keys(propsSchema)
    const hasProps = schemaKeys.length > 0
    const hasOmit = schemaKeys.some((key) => key !== "id")
    const ids = schemaKeys.filter((key) => kindOf(propsSchema[key]) === "id")
    const keyProp = schemaKeys.find((key) => kindOf(propsSchema[key]) === "key")
    const froms: [string, { slot: string; prop: string }][] = []
    for (const key of schemaKeys) {
      const from = fromOf(propsSchema[key], key)
      if (from) {
        froms.push([key, from])
      }
    }
    const required = Object.entries(propsSchema).flatMap(([key, spec]) =>
      typeof spec === "object" && spec.required
        ? (fromOf(spec, key)?.slot ?? [])
        : []
    )
    parts[pascal(slot)] = (props) => {
      const scope = useContext(Scope)
      if (!scope) {
        throw new Error(
          `<${name}${pascal(slot)}> must be used inside <${name}>.`
        )
      }
      for (const parent of required) {
        if (!scope.around[parent]) {
          throw new Error(
            `<${name}${pascal(slot)}> must be used inside <${name}${pascal(parent)}>.`
          )
        }
      }
      if (!hasProps) {
        return usePart(
          scope.handle,
          slot as never,
          noProps as never,
          props,
          tag
        )
      }
      // Unique ids for `id` props left out, made once.
      let made: Record<string, string> | undefined
      if (ids.length > 0) {
        made = {}
        for (const key of ids) {
          made[key] = createUniqueId()
        }
      }
      const part = () => {
        const named = pick(props, propsSchema)
        if (made) {
          for (const key of ids) {
            if (named[key] === undefined) {
              named[key] = made[key]
            }
          }
        }
        for (const [key, from] of froms) {
          if (named[key] === undefined) {
            const value = scope.around[from.slot]?.()[from.prop]
            if (value !== undefined) {
              named[key] = value
            }
          }
        }
        // A list item is keyed by its value's key, which may be an object.
        if (keyProp) {
          named.id = (scope.handle.api as ListApi).internal.keyOf(
            named[keyProp]
          )
        }
        return named
      }
      // An `id` the slot reads, like a toolbar item's key, is the element's own too.
      const element = hasOmit
        ? omit(props, (key) => key !== "id" && key in propsSchema)
        : props
      return usePart(scope.handle, slot as never, part as never, element, tag)
    }
  }
  return parts as unknown as Parts<P, Tags>
}

// How many parts among the children said they're there, like a data select's
// own content. Plain, so the render that wrote it reads it, on the server too,
// where writing a signal is deprecated. The signal carries later changes.
function createChildFlag() {
  let present = 0
  const [version, setVersion] = createSignal(0, { ownedWrite: true })
  return [
    () => {
      if (!isServer) {
        version()
      }
      return present > 0
    },
    (next: boolean) => {
      present += next ? 1 : -1
      if (!isServer) {
        setVersion((count) => count + 1)
      }
    },
  ] as const
}

// The children of a root that renders a part itself unless one is among them,
// and whether one is. They resolve before the answer, since a `Show` after
// them reads its condition as it's made, before the server renders them.
function ownChildren(
  render: (register: (present: boolean) => void) => JSX.Element
) {
  const [present, register] = createChildFlag()
  const resolved = children(() => render(register))
  return [resolved, () => (resolved(), present())] as const
}

// Whether a prop may hold a non-nullish (or, with `allowNull`, defined) value,
// without tracking its getter.
function mayHaveProp<T extends Record<string, any>, K extends keyof T & string>(
  props: T,
  key: K,
  allowNull = false
) {
  return untrack(
    () =>
      !isStatic(props, key) ||
      (allowNull ? props[key] !== undefined : props[key] != null)
  )
}

export {
  callHandler,
  createChildFlag,
  createParts,
  type GenericPartComponent,
  hears,
  mayHaveProp,
  ownChildren,
  type PartAttributes,
  type PartComponent,
  type PartProps,
  type Parts,
  type PrimitiveHandle,
  provided,
  providePrimitive,
  type RenderProp,
  renderAs,
  renderStatic,
  rootScope,
  sharesProps,
  startGiving,
  toSolidProps,
  useAround,
  useHandle,
  useNearest,
  usePart,
  usePrimitive,
}
