// The popup layer every overlay shares: when a popup opens and closes, and
// the attributes its parts carry. `popup-shown.ts` shows it, and loads once a
// popup is on the page. A component calls `createPopupLayer` once in `api`.
import { openAttrs } from "../kernel/attrs"
import { createController } from "../kernel/controller"
import { deriveFromOptions } from "../kernel/derive"
import type {
  ChangeOptions,
  ChangeReason,
  ChangeSource,
} from "../kernel/details"
import { lazily, type Lazy } from "../kernel/lazily"
import type { Store } from "../kernel/store"
import { findLayer, lastClosed, type Layer } from "../platform/layers"
import { focusedBefore, sourceOf } from "../kernel/modality"
import { isBrowser } from "../platform/env"
import { ahead, enforceHidden, keepHidden, writeStyle } from "../platform/style"
import {
  activeElement,
  composedContains,
  watchPortals,
} from "../platform/platform"
import {
  resolveBehavior,
  type PopupBehavior,
  type PopupBehaviorName,
} from "./popup-behavior"
import { registerPopupElement } from "./popup-elements"
import type { Anchor, position, PositionOptions } from "../platform/position"
import { exitAttrs } from "../motion/exit-attrs"
import type { showPopup } from "./popup-shown"

/** How a popup was last opened. Decides where focus goes. */
type PopupOpener =
  "pointer" | "touch" | "keyboard" | "hover" | "imperative" | "initial"

/**
 * Where focus goes. `"trigger"` follows the fallback chain: the trigger, the
 * element focused before opening, the trigger of the popup it was opened from,
 * then the nearest element that survived. `"none"` leaves focus alone. A CSS
 * selector, an element or a function picks a specific element.
 */
type PopupFocusTarget =
  | "trigger"
  | "none"
  | (string & {})
  | HTMLElement
  | (() => HTMLElement | null | undefined)

/**
 * What being modal means. `true` makes the rest of the page inert, locks
 * scroll, traps focus and lets an outside press only close the popup. `false`
 * does none of these. A string keeps exactly one effect: `"pointer"` keeps
 * outside presses from reaching the page, and `"trap-focus"` keeps the focus
 * trap. Each component accepts a documented subset.
 * @stable
 */
type Modal = boolean | "pointer" | "trap-focus"

/** What being modal means, as three separate effects. Components map their `modal` option onto it. */
type PopupModal = {
  /** An outside press only closes the popup and reaches nothing else. */
  consumeOutsidePress: boolean
  /** Tab wraps inside the popup. */
  trapFocus: boolean
  /** The rest of the page is inert and doesn't scroll. */
  inertAndLock: boolean
}

/**
 * How a popup closed, which a controller's `open()` resolves with.
 * @stable
 */
type PopupResult<Reason extends string = string, Result = string> = {
  /** Why it closed, like `"escape-key"` or `"close-press"`. `"unmount"` when the component left the page while open, and `"imperative"` when the `signal` aborted. */
  reason: Reason | "unmount"
  /** How the user closed it: `"mouse"`, `"touch"`, `"pen"`, `"keyboard"`, `"virtual"` or `"programmatic"`. */
  source: ChangeSource
  /** What closed it reported: a Close part's `value`, a form with `method="dialog"` reports its submitter's value, and `close({ returnValue })` passes its own, typed `Result`. */
  returnValue?: Result
}

// Why a popup closed: the close its component requested, or "imperative" for
// one nobody requested, like a controlled `open` prop.
type PopupClose<Reason extends string = string, Result = unknown> = {
  reason: Reason
  source: ChangeSource
  returnValue?: Result
}

/**
 * Why a popup asks its component to close: a dismissal its behavior allows, a
 * form with `method="dialog"`, an aborted `signal`, a sheet swiped away, or
 * an anchor that stopped rendering.
 * Presets and presentations decide which of these a given popup can report.
 */
type PopupCloseReason =
  | "outside-press"
  | "escape-key"
  | "window-blur"
  | "focus-out"
  | "back"
  | "close-press"
  | "imperative"
  | "swipe"
  | "anchor-hidden"

// Every `modal` value is a point in the triple.
function modalTriple(modal: Modal) {
  return {
    consumeOutsidePress: modal === true || modal === "pointer",
    trapFocus: modal === true || modal === "trap-focus",
    inertAndLock: modal === true,
  }
}

// How each input source opens a popup. A screen reader's virtual click moves
// focus in like a key, and an event a script sent opens it like code.
const openerBySource: Record<ChangeSource, PopupOpener> = {
  mouse: "pointer",
  pen: "pointer",
  touch: "touch",
  keyboard: "keyboard",
  virtual: "keyboard",
  programmatic: "imperative",
  agent: "imperative",
}

const openerOf = (event?: Event) =>
  event ? openerBySource[sourceOf(event)] : "imperative"

// A popup opened from code while an agent looks into its component, like a
// list it opens to read the items, isn't modal, takes no focus and gives none
// back as it closes, so a person's focus stays where it was.
const looking = new Set<Element>()
async function withoutFocus<T>(elements: Element[], run: () => Promise<T>) {
  const added = elements.filter((el) => !looking.has(el))
  added.forEach((el) => looking.add(el))
  try {
    return await run()
  } finally {
    added.forEach((el) => looking.delete(el))
  }
}

// Where focus goes on open, by opener. Hover and an open from the start move
// no focus. Touch focuses the popup itself, so no on-screen keyboard appears.
// Anything else asks the component.
function initialFocusPlan(opener: PopupOpener) {
  if (opener === "initial" || opener === "hover") {
    return "none"
  }
  if (opener === "touch") {
    return "popup"
  }
  return "auto"
}

// Whether focus returns after an outside press. Focus stays on a focusable
// element the press reached. A mouse press waits until it's over, because the
// browser's own focus change on mousedown would undo it. A tap dismisses on
// click, after that change, so it returns at once.
function outsidePressFocus(press: {
  type: string
  focusable: boolean
  consumed: boolean
}) {
  if (press.focusable && !press.consumed) {
    return false
  }
  return press.type === "pointerdown" ? ("later" as const) : true
}

function firstUsable<T>(
  candidates: (() => T | null | undefined)[],
  usable: (value: T) => boolean
) {
  for (const candidate of candidates) {
    const value = candidate()
    if (value && usable(value)) {
      return value
    }
  }
}

/**
 * Options every write method on a popup controller takes.
 * @stable
 */
type PopupChangeOptions<Reason extends string = ChangeReason> =
  ChangeOptions<Reason>

/**
 * Options for opening a popup from a controller.
 * @stable
 */
type PopupOpenOptions<
  Payload = unknown,
  Reason extends string = ChangeReason,
> = PopupChangeOptions<Reason> & {
  /** Data for the content to render, like the row a menu acts on. Kept until the next open, so it stays put while the popup animates out. On an open popup it replaces the current payload, like another trigger taking it over, and an `anchor` passed with it moves the popup. */
  payload?: Payload
  /** Positions the popup against this instead of the trigger: an element, a point like `{ x, y }`, or anything with `getBoundingClientRect()`. */
  anchor?: Anchor
  /** Closes the popup, with reason `"imperative"`, when it aborts. An already aborted signal never opens it. */
  signal?: AbortSignal
}

/**
 * Opens, closes and inspects a popup from outside it.
 * @stable
 */
type PopupController<
  Payload = unknown,
  Reason extends string = ChangeReason,
  OpenOptions extends object = {},
  Result = string,
  PayloadReason extends Reason = Reason,
> = {
  /** Whether it's open. False as soon as it starts closing, while it still animates out. */
  isOpen: () => boolean
  /** Opens or closes it. Returns false when the change was canceled or it was already open or closed. */
  setOpen: (open: boolean, options?: PopupChangeOptions<Reason>) => boolean
  /**
   * Opens it, and resolves once it closes, with why, how and any return value. Resolves exactly
   * once and never rejects: on the next close from any source, when `signal` aborts, or with reason
   * `"unmount"` when the component leaves the page.
   */
  open: (
    options?: PopupOpenOptions<Payload, PayloadReason> & OpenOptions
  ) => Promise<PopupResult<Reason, Result>>
  /** Closes it. `returnValue` is passed to the promise `open()` returned. Returns false when the close was canceled or it was already closed. */
  close: (
    options?: PopupChangeOptions<Reason> & { returnValue?: Result }
  ) => boolean
  /** Opens it when it's closed, and closes it when it's open. Returns false when the change was canceled. */
  toggle: (options?: PopupChangeOptions<Reason>) => boolean
  /** The payload of the last open, from a controller or the trigger that opened it. */
  getPayload: () => Payload | undefined
  /** Moves focus to the trigger that opened it last, or the first trigger. */
  focus: () => void
}

/** Creates a popup controller. Components wrap it in their own `create<Name>Controller()`. */
function createPopupController<
  Payload = unknown,
  Reason extends string = ChangeReason,
  OpenOptions extends object = {},
  Result = string,
  PayloadReason extends Reason = Reason,
>() {
  return createController<
    PopupController<Payload, Reason, OpenOptions, Result, PayloadReason>
  >()
}

// The state a popup layer reads, writes and hears: its component's store, or
// a view of one, like the part of a navigation menu's state one item shows.
type PopupStore<State extends object> = Pick<
  Store<State>,
  "get" | "set" | "subscribe"
>

/**
 * Derives the state that changes with a controlled `open`, in the same pass
 * as it, like the highlighted item a closing menu clears. `derive` gets the
 * new `open` and the state before it. See `deriveFromOptions`.
 */
function deriveOpen<State extends { open: boolean }>(
  context: { store: PopupStore<State> },
  keys: (keyof State & string)[],
  derive: (open: boolean, state: State) => Partial<State> | void
) {
  deriveFromOptions(context, keys, (synced, state) =>
    "open" in synced && synced.open !== state.open
      ? derive(!!synced.open, state)
      : undefined
  )
}

// ARIA every popup trigger carries. Only the kind of popup differs. With
// several triggers, only the one that opened the popup is expanded and named
// by it. Before one binds, the id goes to `first`, the first rendered.
function popupTriggerAttrs(
  state: { open: boolean; mounted: boolean; trigger?: string | null },
  id: string,
  haspopup: string,
  key = "",
  first?: string
) {
  const active = state.trigger == null || state.trigger === key
  const open = state.open && active
  const named = (state.trigger ?? first ?? key) === key
  return {
    id: named ? `${id}-trigger` : undefined,
    "aria-haspopup": haspopup,
    "aria-expanded": String(open),
    "aria-controls": active && state.mounted ? `${id}-content` : undefined,
    ...openAttrs(open),
  }
}

function disabledTriggerAttrs(props: {
  disabled?: boolean
  focusableWhenDisabled?: boolean
}) {
  const focusable = props.disabled && props.focusableWhenDisabled
  return {
    disabled: props.disabled && !focusable ? "" : undefined,
    "aria-disabled": focusable ? "true" : undefined,
    "data-disabled": props.disabled ? "" : undefined,
  }
}

function popupShownAttrs(state: { open: boolean; mounted: boolean }) {
  return {
    hidden: state.mounted ? undefined : "",
    ...openAttrs(state.open),
    ...exitAttrs(!state.open && state.mounted),
  }
}

// Attributes every popup carries. `popover` is set when it shows instead, so
// content rendered open on the server is visible before it hydrates.
function popupContentAttrs(
  state: { open: boolean; mounted: boolean },
  id: string
) {
  return {
    id: `${id}-content`,
    tabindex: "-1",
    ...popupShownAttrs(state),
  }
}

// A Range has no direction, so a selection made backwards notes it to keep its caret end.
function readCaret(selection: Selection) {
  const range = selection.getRangeAt(0).cloneRange()
  const backward =
    !range.collapsed &&
    selection.anchorNode === range.endContainer &&
    selection.anchorOffset === range.endOffset
  return { range, backward }
}

// Where focus goes on the next close. `true` returns it, `false` leaves it,
// `"later"` waits for the press to end, and `"unless-moved"` waits a microtask
// and skips the return when another layer opened or took focus meanwhile, like
// a dialog an item opened.
type ReturnMode = boolean | "later" | "unless-moved"

type AttachConfig = {
  // Where the popup goes beside its anchor, read on every check. Needs the
  // popup's `position` option.
  position?: () => PositionOptions
  // What to position against, read on every check. Defaults to the trigger.
  anchor?: () => Anchor | null | undefined
  // Hears each render of the popup's part, so a new side or offset applies
  // at once rather than at the next slow check.
  rendered?: (listener: () => void) => () => void
  initialFocus?: () => HTMLElement | null | undefined | void
  // Whether the content names where focus goes, which a touch open follows
  // instead of focusing the popup, like a search dialog's field.
  chosenFocus?: () => boolean
  // An element shown in the top layer just below the popup, like a dialog's
  // backdrop. It animates in and out with the popup, and pressing it is an outside press.
  backdrop?: () => HTMLElement | undefined
  // The element that goes into the top layer, when it isn't the popup itself:
  // a full-screen element the popup sits in, like a sheet's viewport.
  host?: () => HTMLElement | undefined
  // Stays where it renders instead of going into the top layer, with its
  // backdrop, like a submenu shown in place of its parent's items inside a sheet.
  inline?: boolean
  // Runs when the popup shows, with its layer, and returns a cleanup for when
  // it hides. A sheet rises here.
  onShow?: (layer: Layer) => (() => void) | void
  // Runs as a close starts, before the exit is awaited, so an animation it
  // starts counts toward it. A sheet settles closed here.
  onClose?: () => void
}

// Whether a press on an element landed outside its border box, which is where
// its ::backdrop is. The browser targets the element itself for those.
function outsideBox(point: { x: number; y: number }, rect: DOMRect) {
  return (
    point.x < rect.left ||
    point.x > rect.right ||
    point.y < rect.top ||
    point.y > rect.bottom
  )
}

// The selectors each document's reset covers and its text, shared by every
// copy of ui-sdk on the page, since they write the same style. Made on first
// use, so a bundle without popups drops it.
const resets = () =>
  ((globalThis as Record<symbol, unknown>)[
    Symbol.for("ui-sdk.popover-reset@2")
  ] ??= new WeakMap()) as WeakMap<
    Document,
    { selectors: Set<string>; css: string }
  >

// Undoes the browser's built-in styles for [popover] (centered, fit-content,
// a border, padding and a canvas background), so a popup that isn't
// positioned is a plain fixed element any class can style. In its own cascade
// layer, declared first in the document, so it loses to every author style,
// including utilities in layers, and still beats the browser's. Written again
// with known selectors too, so a page that replaced its adopted sheets gets
// it back.
function resetPopoverStyles(doc: Document, selectors: string[]) {
  let reset = resets().get(doc)
  if (!reset) {
    resets().set(doc, (reset = { selectors: new Set(), css: "" }))
  }
  const known = reset.selectors
  if (!selectors.every((selector) => known.has(selector))) {
    selectors.forEach((selector) => known.add(selector))
    const list = (all: string[]) =>
      all.map((selector) => `${selector}[popover]`).join(", ")
    const covering = [...known].filter((selector) =>
      /-(backdrop|viewport)"\]$/.test(selector)
    )
    // A backdrop or a viewport covers the page, so one given only a color or a scroll still shows.
    const cover = covering.length
      ? ` :where(${list(covering)}) { inset: 0 }`
      : ""
    reset.css = `@layer ui-sdk { :where(${list([...known])}) { inset: auto; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: visible; color: inherit; background: none }${cover} }`
  }
  if (reset.css) {
    writeStyle(doc, "ui-sdk-popover-reset", reset.css)
  }
}

// The code that shows a popup, and the page freeze a modal one adds. They
// load ahead of the first open, so a page ships neither with its first paint.
const shownCode = /* @__PURE__ */ lazily(() => import("./popup-shown"))
const pageFreeze = /* @__PURE__ */ lazily(() => import("./modal"))

/**
 * Loads the code that shows a popup ahead of the first open, with the page
 * freeze when it `freezes` the page, as a modal one does. Content that binds
 * first loads them then, and stays hidden until it has.
 */
function prepareShown(freezes = false) {
  if (!isBrowser) {
    return
  }
  shownCode.preload()
  if (freezes) {
    pageFreeze.preload()
  }
}

const prepared = new WeakSet<string[]>()

/**
 * Writes `resetPopoverStyles` for `selectors` ahead of the first open, with
 * the rule that keeps hidden parts hidden, which the content's bind writes
 * otherwise. Binding still writes both if the popup opens first.
 */
function prepareReset(selectors: string[]) {
  prepareShown()
  if (!isBrowser || prepared.has(selectors)) {
    return
  }
  prepared.add(selectors)
  ahead(() => {
    resetPopoverStyles(document, selectors)
    enforceHidden(document)
  })
}

type PopupLayerOptions<
  State extends { open: boolean; mounted: boolean },
  Reason extends string,
> = Partial<PopupBehavior> & {
  // The behavior to start from. Any behavior option passed here overrides it.
  preset: PopupBehaviorName
  store: PopupStore<State>
  // The component and instance, for the layer stack the devtools show.
  owner?: { component: string; id: string }
  // Looked up live, so a trigger that re-rendered as a new element still works.
  trigger: () => HTMLElement | undefined
  // Where focus returns on close, when that isn't always `trigger`.
  returnTrigger?: () => HTMLElement | undefined
  // Asks the component to close. `focus` says whether focus should return.
  close: (
    reason: PopupCloseReason,
    details: { event?: Event; focus: boolean | "later"; returnValue?: string }
  ) => void
  // Read when the popup shows.
  modal: () => PopupModal
  // The layer this one nests under. Without one, the open popup that contains the trigger.
  parent?: () => Layer | undefined
  // Whether a press on something outside the popup counts as inside, so it
  // doesn't dismiss. By default, presses on the trigger do.
  contains?: (target: Node, event?: Event) => boolean
  // Where focus goes on close.
  finalFocus?: () => PopupFocusTarget | undefined
  // Runs on open before the popup mounts, and on close before it animates
  // out, with why it closed when the popup's control says.
  onOpenChange?: (open: boolean, closed?: PopupClose<Reason>) => void
  // Runs once opening or closing has finished, after any animation. Never for
  // a popup open from the start.
  onOpenChangeComplete?: (open: boolean, closed?: PopupClose<Reason>) => void
  // Escape when this is the topmost layer. Closes by default.
  onEscape?: (event: KeyboardEvent) => void
  // Whether Escape is this popup's while it's the topmost layer. When not, the layer beneath takes it.
  takesEscape?: () => boolean
  // Runs when the popup shows, with its layer. Returns a cleanup for when it hides.
  onShow?: (layer: Layer) => (() => void) | void
  // Elements that stay usable while the popup makes the page inert, like a
  // chat launcher. Presses on them never dismiss it. Read when it shows.
  persistent?: () => Element[]
  // `platform/position.ts`, for popups placed beside an anchor, loaded with the
  // code that shows them. Passed in, so popups that never position, like
  // dialogs, never load it.
  position?: Lazy<{ position: typeof position }>
}

// What a popup layer's two halves share. `createPopupLayer` decides when it
// opens and closes, and `popup-shown.ts` shows it, once its content binds.
type PopupShell<
  State extends { open: boolean; mounted: boolean },
  Reason extends string,
> = {
  options: PopupLayerOptions<State, Reason>
  behavior: PopupBehavior
  store: PopupStore<State>
  bound?: { el: HTMLElement; config: AttachConfig }
  shown?: { el: HTMLElement; cleanup: () => void; backdrop?: HTMLElement }
  layer?: Layer
  closedByPress: boolean
  opener: PopupOpener
  focusPending: boolean
  enterPending: boolean
  // Opened during a pointerdown: the browser's own focus change follows, so focus waits a frame.
  openedOnPress: boolean
  quiet: boolean
  before?: HTMLElement
  scrolled?: Map<Element, [number, number]>
  // The caret in a contenteditable it opened from, which focus alone puts back at the start.
  caret?: ReturnType<typeof readCaret>
  openedWithoutTrigger: boolean
  // Where focus goes when what had it is gone: the popup this one opened from
  // returns to its own target, else the focus that the last close left.
  // Kept after a close, so a popup this one opened can still follow it.
  upstream: (
    take?: (target: HTMLElement) => boolean,
    strict?: boolean
  ) => HTMLElement | undefined
  returnTrigger: () => HTMLElement | undefined
  complete: (open: boolean, closed?: PopupClose<Reason>) => void
  focusOutside: (el: HTMLElement | undefined) => HTMLElement | undefined
  openedFrom: (focused: HTMLElement | undefined) => void
  stopWatching: () => void
  restoreScroll: (el: HTMLElement) => void
}

function createPopupLayer<
  State extends { open: boolean; mounted: boolean },
  Reason extends string = string,
>(options: PopupLayerOptions<State, Reason>) {
  const behavior = resolveBehavior(options.preset, options)
  const { store } = options
  // Made as the first content binds, so it's there once anything is bound or shown.
  let surface: ReturnType<typeof showPopup<State, Reason>> | undefined
  let openedByKey = false
  let returnMode: ReturnMode = true
  // `watchPortals` holds its watcher weakly, so this holds it until it stops.
  let watching:
    | {
        watch: (container: Element | DocumentFragment) => void
        stop: () => void
      }
    | undefined
  let observer: ((open: boolean) => PopupClose<Reason> | undefined) | undefined
  // What stays hidden while the code that shows it loads.
  let held: (() => void)[] | undefined
  const release = () => {
    held?.forEach((show) => show())
    held = undefined
  }
  const self: PopupShell<State, Reason> = {
    options,
    behavior,
    store,
    closedByPress: false,
    opener: store.get().open ? "initial" : "imperative",
    focusPending: behavior.focusOnMount && store.get().open,
    enterPending: false,
    openedOnPress: false,
    quiet: false,
    openedWithoutTrigger: store.get().open,
    upstream: () => undefined,
    returnTrigger: options.returnTrigger ?? options.trigger,
    complete: (open, closed) => options.onOpenChangeComplete?.(open, closed),
    focusOutside,
    openedFrom,
    stopWatching,
    restoreScroll,
  }

  // Whether it stays in the page as `open` changes to this: an open mounts it,
  // and a close leaves it while it animates out, unless nothing of it is in the page.
  const mountedAs = (open: boolean) => open || (!!self.shown?.el && isBrowser)

  // A controlled `open` mounts or unmounts the popup in the same pass.
  deriveOpen({ store }, ["mounted"], (open) =>
    mountedAs(open) === open ? ({ mounted: open } as Partial<State>) : undefined
  )

  // What showing it needs: the code for that, where it's placed, and the
  // page freeze when it's modal now. One that turns modal later loads it then.
  function needed() {
    const codes: Lazy<unknown>[] = [shownCode]
    if (options.position) {
      codes.push(options.position)
    }
    if (options.modal().inertAndLock) {
      codes.push(pageFreeze)
    }
    return codes
  }
  const load = () => Promise.all(needed().map((code) => code.load()))

  // What had focus before a field in the content took it as they mounted,
  // like with React's `autoFocus`, which focuses before the open is heard.
  function focusOutside(el: HTMLElement | undefined) {
    const active = activeElement()
    if (!active || active === active.ownerDocument.body) {
      return
    }
    return el
      ? focusedBefore(active, (node) => composedContains(el, node))
      : active
  }

  function openedFrom(focused: HTMLElement | undefined) {
    self.before = focused
    const selection = focused?.isContentEditable
      ? focused.ownerDocument.getSelection()
      : null
    self.caret =
      selection?.rangeCount && focused!.contains(selection.anchorNode)
        ? readCaret(selection)
        : undefined
    const openerLayer = focused && findLayer(focused)
    const openerTarget = openerLayer ? undefined : lastClosed()
    self.upstream = openerLayer?.returnTarget ?? (() => openerTarget)
  }

  // A field that focuses as the content mounts, like with React's
  // `autoFocus`, scrolls to where the content sits in the page before it
  // shows, so the boxes around the trigger and any container are read first.
  function recordScroll() {
    stopWatching()
    self.scrolled = undefined
    if (!isBrowser || self.bound || !behavior.movesFocus) {
      return
    }
    const positions = new Map<Element, [number, number]>()
    const record = (from: Element | null | undefined) => {
      let at = from
      while (at && !positions.has(at)) {
        positions.set(at, [at.scrollTop, at.scrollLeft])
        at = at.parentElement ?? (at.getRootNode() as Partial<ShadowRoot>).host
      }
    }
    record(options.trigger() ?? document.scrollingElement)
    const watch = (container: Element | DocumentFragment) =>
      record(
        container instanceof Element
          ? container
          : (container as Partial<ShadowRoot>).host
      )
    watching = { watch, stop: watchPortals(watch) }
    self.scrolled = positions
  }

  function stopWatching() {
    watching?.stop()
    watching = undefined
  }

  function restoreScroll(el: HTMLElement) {
    const active = self.scrolled && activeElement()
    if (active && composedContains(el, active)) {
      for (const [box, [top, left]] of self.scrolled!) {
        box.scrollTo({ top, left, behavior: "instant" })
      }
    }
  }

  let wasOpen = store.get().open
  store.subscribe(() => {
    const { open } = store.get()
    if (open === wasOpen) {
      return
    }
    wasOpen = open
    if (open) {
      observer?.(true)
      options.onOpenChange?.(true)
      surface?.reopening()
      const from = options.trigger()
      self.quiet = self.opener === "imperative" && !!from && looking.has(from)
      self.focusPending = !self.quiet
      self.enterPending = true
      returnMode = true
      openedFrom(isBrowser ? focusOutside(self.bound?.el) : undefined)
      recordScroll()
      // A key pressed away from the trigger, like its shortcut in a field,
      // opened it from where focus was, unless that was a popup that just
      // closed, like the last menu of a menubar.
      const trigger = self.returnTrigger()
      const { before } = self
      self.openedWithoutTrigger =
        self.opener === "imperative" ||
        (openedByKey &&
          !!before &&
          !findLayer(before) &&
          !lastClosed() &&
          !(trigger && composedContains(trigger, before)))
      const exiting = !!self.shown
      store.set({ mounted: true } as Partial<State>)
      if (self.bound) {
        surface!.reshow(exiting)
      } else if (!isBrowser) {
        self.enterPending = false
        self.complete(true)
      }
      return
    }
    stopWatching()
    const mode = behavior.movesFocus && !self.quiet && returnMode
    returnMode = true
    self.focusPending = false
    self.enterPending = false
    self.opener = "imperative"
    openedByKey = false
    const closed = observer?.(false)
    self.closedByPress = closed?.reason === "outside-press"
    const el = self.shown?.el
    surface?.closing()
    const from = self.upstream
    const range = self.caret
    self.caret = undefined
    if (!el || !isBrowser) {
      options.onOpenChange?.(false, closed)
      store.set({ mounted: false } as Partial<State>)
      self.complete(false, closed)
      return
    }
    surface!.exit(el, closed, mode, from, range)
  })

  return {
    // Call from the content slot's `bind`. Content kept mounted binds while
    // closed and shows when the popup opens. It waits to be in the document, which
    // Vue's client-only mount binds it before, and for the code that shows it.
    bind(el: HTMLElement, config: AttachConfig = {}) {
      let cancelled = false
      const unregister = registerPopupElement(el)
      const start = () => {
        self.bound = { el, config }
        surface ??= shownCode.loaded()!.showPopup(self)
        surface.bound(el)
      }
      const begin = () => {
        if (needed().every((code) => code.loaded())) {
          start()
          return
        }
        // A field that focused as the content mounted scrolled the page to
        // it, and loses focus as the content hides.
        const focused = activeElement()
        const field =
          focused instanceof HTMLElement && composedContains(el, focused)
            ? focused
            : undefined
        restoreScroll(el)
        self.scrolled = undefined
        // Until its code loads, it would sit in the page unplaced, under its backdrop.
        held = [keepHidden(el)]
        const backdrop = config.backdrop?.()
        if (backdrop) {
          held.push(keepHidden(backdrop))
        }
        void load().then(
          () => {
            release()
            if (cancelled || !el.isConnected) {
              return
            }
            start()
            if (self.shown?.el === el) {
              field?.focus({ preventScroll: true })
            }
          },
          () => {
            release()
            // It can't show, so it closes, and the next open loads the code again.
            if (!cancelled && store.get().open) {
              options.close("imperative", { focus: false })
            }
          }
        )
      }
      if (el.isConnected) {
        begin()
      } else {
        queueMicrotask(() => {
          if (!cancelled && el.isConnected) {
            begin()
          }
        })
      }
      return () => {
        cancelled = true
        release()
        // Read while the content's props are still there, for a return after it's gone.
        const setting = options.finalFocus?.() ?? "trigger"
        unregister()
        if (self.bound?.el !== el) {
          return
        }
        self.bound = undefined
        surface?.unbound(el, setting)
      }
    },
    // Call from the content's keydown, for keys from this popup only.
    keydown: (event: KeyboardEvent) => surface?.keydown(event),
    // Call from the trigger's keydown. Tab from the trigger enters an open
    // flowing popup, even when it renders somewhere else in the document.
    triggerKeydown: (event: KeyboardEvent) => surface?.triggerKeydown(event),
    // Call before opening, with how and from what event.
    opening(by: PopupOpener, event?: Event) {
      self.opener = by
      self.openedOnPress = event?.type === "pointerdown"
      openedByKey = event?.type === "keydown"
      if (isBrowser) {
        needed().forEach((code) => code.preload())
      }
    },
    opener: () => self.opener,
    // For the popup's control only: hears every open and close first, from any
    // source, and returns why a close happened. A second call replaces the first.
    observe(listener: (open: boolean) => PopupClose<Reason> | undefined) {
      observer = listener
    },
    // Asks the component to close, returning focus, like a sheet swiped away.
    requestClose: (reason: PopupCloseReason, event?: Event) =>
      options.close(reason, { event, focus: true }),
    // Where focus goes on the next close. Reset after every close, and on open.
    returnFocus(mode: ReturnMode) {
      returnMode = mode
    },
    // Runs the component's initial focus now, like when a controller asks an open popup.
    initialFocus: (
      resolve?: () => HTMLElement | null | undefined | void,
      chosen?: () => boolean
    ) => surface?.initialFocus(resolve, chosen),
    // Places the shown popup again now, without animating, like once its size is known.
    place: () => surface?.place(),
    // Checks the shown popup's placement without starting it over, like when
    // its arrow binds late, so an animation it runs goes on.
    checkPlacement: () => surface?.checkPlacement(),
    // Applies `modal` again while shown, after it changed, like a sheet
    // crossing the snap point above which it's modal. Focus doesn't move.
    updateModal: () => surface?.updateModal(),
    layer: () => self.layer,
    element: () => self.shown?.el,
    // For a component whose state the layer reads through a lens, which
    // derives `mounted` with a controlled `open` itself.
    mountedAs,
    // Call from a backdrop's `bind`. A backdrop that binds after its popup
    // has shown goes into the top layer, and the popup goes back above it.
    // Returns a cleanup.
    backdrop(backdrop: HTMLElement) {
      if (surface) {
        return surface.backdrop(backdrop)
      }
      held?.push(keepHidden(backdrop))
      return () => {}
    },
  }
}

type Popup<Reason extends string = string> = ReturnType<
  typeof createPopupLayer<{ open: boolean; mounted: boolean }, Reason>
>

export {
  type AttachConfig,
  createPopupLayer,
  createPopupController,
  deriveOpen,
  disabledTriggerAttrs,
  firstUsable,
  initialFocusPlan,
  type Modal,
  modalTriple,
  openerOf,
  outsideBox,
  outsidePressFocus,
  pageFreeze,
  type Popup,
  type PopupChangeOptions,
  type PopupClose,
  type PopupCloseReason,
  popupContentAttrs,
  type PopupController,
  type PopupFocusTarget,
  type PopupModal,
  type PopupOpener,
  type PopupOpenOptions,
  type PopupResult,
  type PopupShell,
  popupShownAttrs,
  popupTriggerAttrs,
  prepareReset,
  prepareShown,
  readCaret,
  resetPopoverStyles,
  type ReturnMode,
  shownCode,
  withoutFocus,
}
