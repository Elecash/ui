// What a popup does once its content is in the page: the top layer,
// positioning, dismissal, modal side effects, Tab handling and where focus
// goes. `popup.ts` decides when it opens and closes, and loads this.
import { on } from "../kernel/events"
import {
  activeLayers,
  escapeLayer,
  findLayer,
  lastEscape,
  layerContains,
  layerCount,
  markClosed,
  openedSince,
  pushLayer,
  type Layer,
} from "../platform/layers"
import { moveFocus, restoreFocus, trackInput } from "../kernel/modality"
import { isAfter } from "../kernel/order"
import { isHandingOver } from "../kernel/primitive"
import { afterPaint, entering } from "../platform/style"
import {
  activeElement,
  composedClosest,
  composedContains,
  rendersInside,
  supportsTopLayer,
} from "../platform/platform"
import { guardFrames } from "./frame-guards"
import { animateIn, animateOutTogether, writeOpen } from "../motion/presence"
import {
  composedTabbables,
  nextTabbable,
  positiveTabStops,
  radioGroup,
  tabbables,
} from "../focus/tabbable"
import { focusLost } from "../focus/keep-focus"
import {
  firstUsable,
  initialFocusPlan,
  modalTriple,
  outsideBox,
  outsidePressFocus,
  pageFreeze,
  readCaret,
  type AttachConfig,
  type PopupClose,
  type PopupFocusTarget,
  type PopupShell,
  type ReturnMode,
} from "./popup"

const selectableTypes = new Set([
  "text",
  "search",
  "url",
  "tel",
  "email",
  "password",
])

// Like Tab, landing on a filled text field selects its text, so typing replaces
// it, as in a rename dialog. The field whose popup is open, like a combobox
// input in its sheet, keeps what was typed.
function selectFilled(el: HTMLElement) {
  if (
    el.localName === "input" &&
    selectableTypes.has((el as HTMLInputElement).type) &&
    (el as HTMLInputElement).value &&
    el.getAttribute("aria-expanded") !== "true"
  ) {
    ;(el as HTMLInputElement).select()
  }
}

const focusableSelector =
  "a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]"

function resolveTarget(target: PopupFocusTarget, root: ParentNode) {
  if (typeof target === "function") {
    return target() ?? undefined
  }
  if (typeof target === "string") {
    return root.querySelector<HTMLElement>(target) ?? undefined
  }
  return target
}

function usable(el: HTMLElement) {
  return el.isConnected && !composedClosest(el, "[inert]")
}

function focusIsLost() {
  const active = activeElement()
  return !active || focusLost(active)
}

// What has focus as `el`'s own tree sees it, or null when focus is outside
// that tree. The document sees only the shadow host around focus, which is
// outside a popup in the same shadow root. Works in closed shadow roots too.
function focusedFrom(el: Element) {
  return (el.getRootNode() as Document | ShadowRoot).activeElement
}

let answering: (() => void)[] | undefined

// Android's back gesture, through a CloseWatcher. Only on Android: elsewhere
// it takes Escape too, which the layers handle. A request for an Escape they
// just handled is ignored. Returns a cleanup, or nothing where unsupported.
function watchClose(close: (event: Event) => boolean) {
  const Watcher = (
    globalThis as {
      CloseWatcher?: new () => EventTarget & { destroy: () => void }
    }
  ).CloseWatcher
  if (!Watcher || !/Android/.test(navigator.userAgent)) {
    return
  }
  let watcher: (EventTarget & { destroy: () => void }) | undefined
  let stopped = false
  const watch = () => {
    if (stopped) {
      return
    }
    try {
      watcher = new Watcher()
    } catch {
      return
    }
    let answered = false
    watcher.addEventListener("cancel", (event) => {
      // One back gesture asks every watcher made with no user activation
      // between them, newest first, like a menu's and its submenu's opened by
      // hover. Only the topmost popup closes, and the others watch again.
      const first = !answering
      if (first) {
        const rewatch: (() => void)[] = (answering = [])
        setTimeout(() => {
          answering = undefined
          for (const watch of rewatch.reverse()) {
            watch()
          }
        })
      }
      if (first && performance.now() - lastEscape() >= 100) {
        answered = true
        // A popup that stays open keeps Back only while the page has a user
        // activation to spend; without one, Back leaves the page.
        if (close(event)) {
          event.preventDefault()
        }
      } else {
        event.preventDefault()
      }
    })
    watcher.addEventListener("close", () => {
      if (!answered) {
        answering?.push(watch)
      }
    })
  }
  watch()
  return () => {
    stopped = true
    watcher?.destroy()
  }
}

const claimedFocus = new WeakSet<Event>()
// Each shown layer's own elements, which a parent that turns modal later keeps out of its inert.
const layerParts = new WeakMap<Layer, HTMLElement[]>()
// Each shown layer's popup with what holds it, like a sheet's viewport.
const layerHosts = new WeakMap<Layer, HTMLElement>()
const freezing = new WeakSet<Layer>()
// Shows a layer's popup again from the start, when it sits inside an element:
// its content does where the app renders it, or its trigger does.
const showsAgain = new WeakMap<
  Layer,
  { inside: (el: HTMLElement) => boolean; again: () => void }
>()

// A modal spares what shows above it: a layer opened from it, a newer layer
// that freezes the page like a confirm, and anything opened from that one.
function above(layer: Layer, modal: Layer) {
  for (let up: Layer | undefined = layer; up; up = up.parent) {
    if (
      up === modal ||
      (freezing.has(up) && (up.order ?? 0) > (modal.order ?? 0))
    ) {
      return true
    }
  }
  return false
}

/**
 * The half of a popup layer that shows it, made once its content binds.
 * `createPopupLayer` hands it every bind, open and close.
 */
function showPopup<
  State extends { open: boolean; mounted: boolean },
  Reason extends string = string,
>(self: PopupShell<State, Reason>) {
  const { options, behavior, store } = self
  const tabMode = () =>
    typeof behavior.tab === "function"
      ? behavior.tab(options.modal())
      : behavior.tab
  let stopExit: (() => void) | undefined
  let releaseInert: (() => void) | undefined
  let releaseWatcher: (() => void) | undefined
  let tabbing = false
  // Neighbours are held weakly, since the trigger's can be the content, which
  // they'd keep in memory once it unmounts. One that's gone was out of the page.
  let path: {
    node: Element
    next: WeakRef<Element> | null
    previous: WeakRef<Element> | null
  }[] = []
  let place: (() => void) | undefined
  let checkPlacement: (() => void) | undefined
  let remodal: (() => void) | undefined

  // Where focus goes back to, in order. Opened without its trigger, what had
  // focus comes first, since the trigger was never used.
  function returnChain(
    el: HTMLElement | undefined,
    take?: (target: HTMLElement) => boolean,
    from = self.upstream,
    strict = false
  ) {
    const inherited = () => from(take, strict)
    const nearby = () => neighbour(el, strict)
    return self.openedWithoutTrigger
      ? [
          () => self.before,
          inherited,
          self.returnTrigger,
          nearby,
          options.trigger,
        ]
      : [
          self.returnTrigger,
          () => self.before,
          inherited,
          nearby,
          options.trigger,
        ]
  }

  // A popup opened from this one returns here after this one closed, trying
  // each target in turn with its own `take`. Reopened from that popup, each
  // leads back to the other, so the lookup stops there.
  let resolving = false
  function returnTarget(
    take: (target: HTMLElement) => boolean = usable,
    strict = false
  ) {
    if (resolving) {
      return
    }
    resolving = true
    try {
      return firstUsable(
        returnChain(self.shown?.el, take, self.upstream, strict),
        take
      )
    } finally {
      resolving = false
    }
  }

  // With `strict`, what took the place of a trigger that left isn't a neighbour.
  function neighbour(el: HTMLElement | undefined, strict = false) {
    const trigger = path[0]?.node
    // A trigger still in the page that can't take focus, like one disabled while
    // it was open, hands focus to what follows it, as one that left does. One
    // inside the popup, like an input a sheet moves into its header, isn't one.
    if (trigger?.isConnected && !el?.contains(trigger)) {
      for (const node of [
        ...path.slice(1).map((step) => step.node),
        trigger.ownerDocument!.body,
      ]) {
        const list = tabbables(node as Element).filter(
          (candidate) => !el?.contains(candidate)
        )
        const found =
          list.find(
            (candidate) =>
              isAfter(trigger, candidate) && !trigger.contains(candidate)
          ) ?? list.filter((candidate) => isAfter(candidate, trigger)).pop()
        if (found) {
          return found
        }
      }
      return
    }
    const index = path.findIndex(
      (step, i) => !step.node.isConnected && path[i + 1]?.node.isConnected
    )
    if (index === -1) {
      return
    }
    const step = path[index]
    const next = step.next?.deref()
    const previous = step.previous?.deref()
    const parent = path[index + 1].node
    const inPlace = (sibling: Element | undefined): sibling is Element =>
      !!sibling?.isConnected && sibling.parentNode === parent
    const closed = inPlace(next)
      ? next.previousElementSibling === (step.previous ? previous : null)
      : !step.next &&
        (step.previous
          ? inPlace(previous) && !previous.nextElementSibling
          : !parent.firstElementChild)
    if (strict && !closed) {
      return
    }
    const from = (node: Node, candidate: Node) =>
      node.contains(candidate) || isAfter(node, candidate)
    const after = inPlace(next)
      ? (candidate: Node) => from(next, candidate)
      : inPlace(previous)
        ? (candidate: Node) =>
            isAfter(previous, candidate) && !previous.contains(candidate)
        : (candidate: Node) => from(parent, candidate)
    for (const { node } of path.slice(index + 1)) {
      const list = tabbables(node as Element).filter(
        (candidate) => !el?.contains(candidate)
      )
      const prior = inPlace(previous)
        ? list
            .filter(
              (candidate) =>
                !from(previous, candidate) || previous.contains(candidate)
            )
            .pop()
        : undefined
      const found = list.find(after) ?? prior ?? list[0]
      if (found) {
        return found
      }
    }
  }

  function returnFocus(
    el: HTMLElement,
    from: typeof self.upstream,
    strict = false,
    range?: ReturnType<typeof readCaret>,
    setting = options.finalFocus?.() ?? "trigger"
  ) {
    if (setting === "none") {
      return
    }
    // Focusing can fail, on a hidden or inert element. Then the next one gets a
    // turn, in the popups this one inherits its target from too.
    const take = (target: HTMLElement) => {
      if (!usable(target) || el.contains(target)) {
        return false
      }
      // A caret the app placed in it while open wins over the saved one.
      const selection = target.ownerDocument.getSelection()
      const kept =
        range && target === self.before
          ? selection?.rangeCount && target.contains(selection.anchorNode)
            ? readCaret(selection)
            : range
          : undefined
      restoreFocus(target)
      if (activeElement() !== target) {
        return false
      }
      if (kept && target.contains(kept.range.startContainer)) {
        const { startContainer, startOffset, endContainer, endOffset } =
          kept.range
        if (kept.backward) {
          selection?.setBaseAndExtent(
            endContainer,
            endOffset,
            startContainer,
            startOffset
          )
        } else {
          selection?.setBaseAndExtent(
            startContainer,
            startOffset,
            endContainer,
            endOffset
          )
        }
      }
      return true
    }
    const chain = returnChain(el, take, from, strict)
    if (setting !== "trigger") {
      chain.unshift(() => resolveTarget(setting, el.ownerDocument))
    }
    firstUsable(chain, take)
  }

  function initialFocus(
    resolve?: () => HTMLElement | null | undefined | void,
    chosen?: () => boolean
  ) {
    if (
      !self.focusPending ||
      !self.shown ||
      !store.get().open ||
      !behavior.movesFocus
    ) {
      return
    }
    self.focusPending = false
    const planned = initialFocusPlan(self.opener)
    const plan =
      (self.opener === "initial" && behavior.focusOnMount) ||
      (planned === "popup" && chosen?.())
        ? ("auto" as const)
        : planned
    if (plan === "none") {
      return
    }
    const run = () => {
      if (!self.shown || !store.get().open) {
        return
      }
      const target = plan === "popup" ? self.shown.el : resolve?.()
      if (!target) {
        return
      }
      moveFocus(target)
      // The target's focus handler can close the popup.
      if (!self.shown || !store.get().open) {
        return
      }
      const active = activeElement()
      // A target that can't take focus, like a disabled button, would leave
      // focus behind the popup, so the content takes it.
      if (
        !active ||
        (!composedContains(target, active) &&
          !composedContains(self.shown.el, active))
      ) {
        moveFocus(self.shown.el)
        return
      }
      selectFilled(target)
    }
    if (self.openedOnPress) {
      // The pointer can reach an item before the frame, which focuses it.
      requestAnimationFrame(() => {
        const active = activeElement()
        if (
          !self.shown ||
          !active ||
          !composedContains(self.shown.el, active)
        ) {
          run()
        }
      })
    } else {
      run()
    }
  }

  function attach(el: HTMLElement, config: AttachConfig, binding: boolean) {
    const cleanups: (() => void)[] = []
    const trigger = options.trigger()
    const host = config.host?.() ?? el
    self.stopWatching()
    // Mounted open, like a dialog a menu item opens, focus returns to what
    // had it as the popup mounted, since no open recorded it.
    if (self.opener === "initial" && !self.before) {
      self.openedFrom(self.focusOutside(el))
    }
    const wasHidden = el.hasAttribute("hidden")
    el.removeAttribute("hidden")
    host.removeAttribute("hidden")
    // The backdrop goes into the top layer first, so it sits just below the popup.
    const backdrop = self.shown?.backdrop
    if (backdrop) {
      const stop = showBackdrop(backdrop, config.inline)
      cleanups.push(() => {
        stop()
        hideBackdrop(backdrop)
      })
    }
    if (!config.inline) {
      host.setAttribute("popover", "manual")
      try {
        host.showPopover()
      } catch {}
      const active = self.scrolled && activeElement()
      if (active && composedContains(el, active)) {
        for (const [box, [top, left]] of self.scrolled!) {
          box.scrollTo({ top, left, behavior: "instant" })
        }
      }
    }
    self.scrolled = undefined
    // Content that binds open, or that waited hidden, like a list a closed
    // select mounted for its labels, wasn't showing, so nothing in it is moving.
    if (binding || wasHidden) {
      entering.add(el)
    }
    const position = options.position?.loaded()?.position
    if (config.position && position) {
      const placement = position(
        () => config.anchor?.() ?? options.trigger(),
        el,
        config.position,
        // Nothing shows the popup's place, but it would still take the next
        // Escape or outside press, and come back open with its anchor.
        () => options.close("anchor-hidden", { focus: false })
      )
      place = placement.place
      checkPlacement = placement.follow
      cleanups.push(placement, () => (place = checkPlacement = undefined))
      if (config.rendered) {
        cleanups.push(config.rendered(placement.follow))
      }
    }
    if (!config.inline && !supportsTopLayer() && !host.style.zIndex) {
      host.style.zIndex = "2147483000"
    }
    cleanups.push(
      animateIn(
        el,
        self.enterPending
          ? () => {
              self.enterPending = false
              self.complete(true)
            }
          : undefined
      )
    )
    trackInput()

    let modal = self.quiet ? modalTriple(false) : options.modal()
    const blur = behavior.blur
    const persistent = options.persistent?.() ?? []
    // A press on the popup's ::backdrop targets the popup itself, outside its box.
    const pressedBackdrop = (target: Node, event?: Event) =>
      target === el &&
      !!event &&
      "clientX" in event &&
      outsideBox(
        { x: (event as MouseEvent).clientX, y: (event as MouseEvent).clientY },
        el.getBoundingClientRect()
      )
    // Element neighbours, since a framework's anchor comments beside the trigger,
    // like Svelte's, leave with it. Without a trigger, what had focus stands in.
    // Content that binds again after either is gone keeps the way to where it was.
    const returnsTo =
      self.returnTrigger() ??
      (!trigger && self.before?.isConnected ? self.before : undefined)
    if (returnsTo || !trigger) {
      path = []
    }
    for (
      let node: Element | null = returnsTo ?? null;
      node && node !== el.ownerDocument.body;
      node = node.parentElement
    ) {
      const { nextElementSibling: next, previousElementSibling: previous } =
        node
      path.push({
        node,
        next: next && new WeakRef(next),
        previous: previous && new WeakRef(previous),
      })
    }

    const own: Layer = {
      // Without a trigger, it nests under the open popup it renders inside in
      // the app, though a container takes it elsewhere in the page.
      parent:
        options.parent?.() ??
        (trigger
          ? findLayer(trigger)
          : activeLayers()
              .reverse()
              .find((layer) => {
                const around = layerHosts.get(layer) ?? layer.el
                return !!around && rendersInside(around, el)
              })),
      active: () => store.get().open,
      exiting: () => !store.get().open && store.get().mounted,
      modal: modal.consumeOutsidePress,
      blocking:
        typeof behavior.blocking === "function"
          ? behavior.blocking(modal)
          : behavior.blocking,
      outsidePress: behavior.outsidePress,
      shield: behavior.shield,
      component: options.owner?.component,
      id: options.owner?.id,
      el,
      covers: (target) => host.contains(target),
      contains: (target, event) =>
        (el.contains(target) && !pressedBackdrop(target, event)) ||
        persistent.some((node) => node.contains(target)) ||
        (options.contains
          ? options.contains(target, event)
          : !!options.trigger()?.contains(target)),
      overBackdrop: (x, y) =>
        self.closedByPress &&
        !!self.shown?.backdrop &&
        !outsideBox({ x, y }, self.shown.backdrop.getBoundingClientRect()) &&
        outsideBox({ x, y }, el.getBoundingClientRect()),
      returnTarget,
      onOutsidePress: (event) => {
        const target = event.composedPath()[0] as Element | undefined
        options.close("outside-press", {
          event,
          focus: outsidePressFocus({
            type: event.type,
            focusable: !!target?.closest?.(focusableSelector),
            consumed: modal.consumeOutsidePress,
          }),
        })
      },
      takesEscape: options.takesEscape,
      onEscape: (event) => {
        event.preventDefault()
        if (options.onEscape) {
          options.onEscape(event)
        } else {
          options.close("escape-key", { event, focus: true })
        }
      },
      onBlur:
        blur === "never"
          ? undefined
          : blur === "always"
            ? (event) => options.close("window-blur", { event, focus: false })
            : // A click into an iframe never reaches the page.
              (event) =>
                setTimeout(() => {
                  const active =
                    focusedFrom(el) ?? el.ownerDocument.activeElement
                  if (active?.tagName === "IFRAME" && !el.contains(active)) {
                    options.close("focus-out", { event, focus: false })
                  }
                }),
    }
    self.layer = own
    layerParts.set(own, [el, ...(backdrop ? [backdrop] : [])])
    layerHosts.set(own, host)
    cleanups.push(pushLayer(own))
    showsAgain.set(own, {
      inside: (outer) =>
        rendersInside(outer, el) || (!!trigger && outer.contains(trigger)),
      again: () => {
        const focused = activeElement()
        hide()
        for (const part of [host, backdrop]) {
          try {
            part?.hidePopover()
          } catch {}
        }
        show()
        if (focused && focused !== activeElement()) {
          ;(focused as HTMLElement).focus({ preventScroll: true })
        }
      },
    })
    if (modal.inertAndLock) {
      freezing.add(own)
    }
    for (const onShow of [options.onShow, config.onShow]) {
      const cleanup = onShow?.(own)
      if (cleanup) {
        cleanups.push(cleanup)
      }
    }
    let releaseLock: (() => void) | undefined
    let releaseOwnInert: (() => void) | undefined
    let pendingFreeze: (() => void) | undefined
    // Whether the page should be frozen, which the freeze's code reads once it has loaded.
    let wantsFreeze = false
    const freezePage = (frozen?: (focused: Element | null) => void) => {
      wantsFreeze = true
      const freeze = pageFreeze.loaded()
      if (!freeze) {
        void pageFreeze.load().then(() => {
          if (wantsFreeze && !releaseLock && store.get().open) {
            freezePage(frozen)
          }
        })
        return
      }
      const keep = [
        el,
        ...(self.shown?.backdrop ? [self.shown.backdrop] : []),
        ...(persistent as HTMLElement[]),
      ]
      if (trigger && behavior.keepTrigger) {
        keep.push(trigger)
      }
      // The page freezes a paint after opening, so a confirm opened in between
      // is already above this one.
      for (const layer of activeLayers()) {
        if (layer !== own && above(layer, own)) {
          keep.push(...(layerParts.get(layer) ?? []))
        }
      }
      const focused = activeElement()
      // The lock measures the page, so it goes before the page turns inert,
      // while layout is still clean. After it, that read restyles half the page.
      releaseLock = freeze.lockScroll(el.ownerDocument, el)
      const inert = freeze.inertOutside(keep)
      own.keep = inert.keep
      releaseInert = releaseOwnInert = inert
      frozen?.(focused)
    }
    const thawPage = () => {
      wantsFreeze = false
      pendingFreeze?.()
      releaseOwnInert?.()
      releaseLock?.()
      if (releaseInert === releaseOwnInert) {
        releaseInert = undefined
      }
      releaseOwnInert = releaseLock = own.keep = undefined
    }
    if (modal.inertAndLock) {
      // Both restyle the whole page, which on a phone takes longer than drawing
      // the popup. So they wait until the popup has painted.
      pendingFreeze = afterPaint(() => {
        pendingFreeze = undefined
        if (!store.get().open) {
          return
        }
        // Focus that rested on the page, inert now, moves in.
        freezePage((focused) => {
          if (
            tabMode() === "trap" &&
            focused &&
            !usable(focused as HTMLElement)
          ) {
            self.focusPending = true
            initialFocus(config.initialFocus, config.chosenFocus)
          }
        })
      })
    }
    remodal = () => {
      const next = self.quiet ? modalTriple(false) : options.modal()
      own.modal = next.consumeOutsidePress
      own.blocking =
        typeof behavior.blocking === "function"
          ? behavior.blocking(next)
          : behavior.blocking
      if (next.inertAndLock) {
        freezing.add(own)
      } else {
        freezing.delete(own)
      }
      if (next.inertAndLock && !modal.inertAndLock && store.get().open) {
        freezePage()
      } else if (!next.inertAndLock && modal.inertAndLock) {
        thawPage()
      }
      modal = next
    }
    cleanups.push(thawPage, () => (remodal = undefined))
    // A modal beneath spares this layer when it shows above it, like a confirm
    // opened from code over a dialog, not only when it opened from that modal.
    const beneath = new Set(activeLayers())
    for (let up = own.parent; up; up = up.parent) {
      beneath.add(up)
    }
    beneath.delete(own)
    for (const layer of beneath) {
      if (layer.keep && above(own, layer)) {
        for (const part of [el, ...(backdrop ? [backdrop] : [])]) {
          cleanups.push(layer.keep(part))
        }
      }
    }
    if (tabMode() === "flow" && behavior.dismissOnFocusLoss) {
      let press: MouseEvent | undefined
      cleanups.push(
        on(
          el.ownerDocument,
          "mousedown",
          (event) => {
            press = event
            tabbing = false
            setTimeout(() => {
              if (press === event) {
                press = undefined
              }
            })
          },
          { capture: true }
        ),
        on(el.ownerDocument, "focusin", (event) => {
          tabbing = false
          const target = (focusedFrom(el) ?? event.target) as Node
          if (!store.get().open || layerContains(own, target)) {
            return
          }
          if (press && own.contains(target, press)) {
            return
          }
          options.close("focus-out", { event, focus: false })
        }),
        // Tab out of the page lands on the body, which fires no focusin. Other
        // blurs to nothing, like a focused control going away, leave it open.
        on(el, "focusout", (event) => {
          if (!tabbing || event.relatedTarget) {
            return
          }
          setTimeout(() => {
            const now = activeElement(el.ownerDocument)
            if (store.get().open && !(now && layerContains(own, now))) {
              options.close("focus-out", { event, focus: false })
            }
          })
        })
      )
    }
    if (behavior.movesFocus) {
      // Focus falls to the page when the element holding it is removed,
      // disabled, hidden or made inert. A task later, so a list that recovers
      // focus to an item of its own goes first.
      let focused: Element | undefined
      let recovering: ReturnType<typeof setTimeout> | undefined
      const recover = (from: Element) => {
        clearTimeout(recovering)
        recovering = setTimeout(() => {
          const active = activeElement(el.ownerDocument)
          if (
            store.get().open &&
            focusLost(from) &&
            (!active || focusLost(active))
          ) {
            moveFocus(el)
          }
        })
      }
      // Firefox and Safari fire no focusout for a focused element that's
      // removed, disabled, hidden or made inert. Only a change around it can
      // hide it, so positioning the popup never forces a style read.
      const lost = new MutationObserver((records) => {
        if (!focused) {
          return
        }
        const target = focused
        const around = records.some(
          (record) =>
            record.type === "attributes" &&
            record.target !== el &&
            composedContains(record.target, target)
        )
        if (!focused.isConnected || (around && focusLost(focused))) {
          recover(focused)
          focused = undefined
        }
      })
      const watched = { childList: true, subtree: true, attributes: true }
      const track = (target: Element) => {
        focused = target
        for (
          let root = target.getRootNode();
          root instanceof ShadowRoot && root !== el.getRootNode();
          root = root.host.getRootNode()
        ) {
          lost.observe(root, watched)
        }
      }
      lost.observe(el, watched)
      // A field can focus as the content mounts, like with React's `autoFocus`.
      const current = activeElement(el.ownerDocument)
      if (current && composedContains(el, current)) {
        track(current)
      }
      // A submenu renders inside its parent's content, so only the innermost
      // popup takes a focus event, and the parent never pulls focus out of it.
      const claim = (event: Event) => {
        if (claimedFocus.has(event)) {
          return false
        }
        claimedFocus.add(event)
        return true
      }
      cleanups.push(
        on(el, "focusin", (event) => {
          if (claim(event)) {
            track(event.composedPath()[0] as Element)
          }
        }),
        on(el, "focusout", (event) => {
          if (!claim(event)) {
            return
          }
          focused = undefined
          if (!event.relatedTarget) {
            recover(event.composedPath()[0] as Element)
          }
        }),
        () => {
          lost.disconnect()
          clearTimeout(recovering)
        }
      )
    }
    cleanups.push(guardFrames(el, () => tabMode() === "trap"))
    if (behavior.closeWatcher) {
      const stop = watchClose((event) => {
        options.close("back", { event, focus: true })
        return store.get().open
      })
      if (stop) {
        releaseWatcher = stop
        cleanups.push(() => {
          stop()
          if (releaseWatcher === stop) {
            releaseWatcher = undefined
          }
        })
      }
    }
    let seen: Event | undefined
    const onSubmit = (event: Event, form = event.target as HTMLFormElement) => {
      seen = event
      const submitter = (event as SubmitEvent)
        .submitter as HTMLButtonElement | null
      const method =
        submitter?.getAttribute("formmethod") ?? form.getAttribute("method")
      if (
        event.defaultPrevented ||
        method?.toLowerCase() !== "dialog" ||
        findLayer(form) !== own
      ) {
        return
      }
      event.preventDefault()
      options.close("close-press", {
        event,
        focus: true,
        returnValue: submitter?.value || undefined,
      })
    }
    // On the root, so the page's submit handlers run first, like React's on
    // its container, and a form whose submit one prevents stays open. A submit
    // stopped before the root is checked once it has finished, as natively.
    let late: ReturnType<typeof setTimeout> | undefined
    const onOwnSubmit = (event: Event) => {
      const form = event.target as HTMLFormElement
      late = setTimeout(() => seen !== event && onSubmit(event, form))
    }
    const root = el.getRootNode()
    root.addEventListener("submit", onSubmit)
    el.addEventListener("submit", onOwnSubmit, true)
    cleanups.push(() => {
      root.removeEventListener("submit", onSubmit)
      el.removeEventListener("submit", onOwnSubmit, true)
      clearTimeout(late)
    })

    // A trapping popup that binds again while open, like when the page a
    // framework kept away comes back, has to hold focus again. Focus left
    // with that page, or rests on what the popup just made inert.
    if (
      store.get().open &&
      !self.focusPending &&
      tabMode() === "trap" &&
      focusIsLost()
    ) {
      self.focusPending = true
    }
    // A popup inside this one that showed first, like nested dialogs mounted
    // open in one commit, shows again, so it lands above this one and nests under it.
    // Only the nearest ones: each shows the popups inside it again in turn.
    const inside = activeLayers().filter(
      (other) => other !== own && showsAgain.get(other)?.inside(host)
    )
    for (const other of inside) {
      const shows = showsAgain.get(other)!
      const nested = inside.some(
        (mid) =>
          mid !== other && mid.el instanceof HTMLElement && shows.inside(mid.el)
      )
      if (!nested) {
        shows.again()
      }
    }
    // Children bind in the same commit. Focus once they have.
    queueMicrotask(() => initialFocus(config.initialFocus, config.chosenFocus))

    return () => {
      cleanups.forEach((cleanup) => cleanup())
      if (self.layer === own) {
        self.layer = undefined
      }
      // A framework can detach and reattach a live element, like React's
      // StrictMode. Hiding would send focus back to the trigger.
      if (store.get().mounted) {
        return
      }
      // The framework can render `hidden` a task later, and until then a class
      // that sets display shows the content out of the top layer.
      el.toggleAttribute("hidden", true)
      if (!config.inline) {
        try {
          host.hidePopover()
        } catch {}
      }
    }
  }

  function show(binding = false) {
    if (!self.bound || self.shown) {
      return
    }
    const { el, config } = self.bound
    self.shown = { el, cleanup: () => {}, backdrop: config.backdrop?.() }
    self.shown.cleanup = attach(el, config, binding)
  }

  function showBackdrop(backdrop: HTMLElement, inline = false) {
    backdrop.removeAttribute("hidden")
    if (inline) {
      return animateIn(backdrop)
    }
    backdrop.setAttribute("popover", "manual")
    try {
      backdrop.showPopover()
    } catch {}
    if (!supportsTopLayer() && !backdrop.style.zIndex) {
      backdrop.style.zIndex = "2147483000"
    }
    return animateIn(backdrop)
  }

  function hideBackdrop(backdrop: HTMLElement) {
    if (!store.get().mounted) {
      backdrop.toggleAttribute("hidden", true)
      try {
        backdrop.hidePopover()
      } catch {}
    }
  }

  function hide() {
    if (!self.shown) {
      return
    }
    const { cleanup } = self.shown
    self.shown = undefined
    cleanup()
  }

  // Escape closes the popup before its ancestors hear the key. Tab stays
  // inside a trapping popup, goes back to the page after the trigger from a
  // flowing one, wherever it renders, and closes a menu-like one.
  function keydown(event: KeyboardEvent) {
    tabbing = event.key === "Tab"
    if (event.key === "Escape" && self.layer) {
      return escapeLayer(self.layer, event)
    }
    const popup = self.shown?.el
    if (event.key !== "Tab" || !popup) {
      return
    }
    const mode = tabMode()
    if (mode === "native") {
      return
    }
    if (mode === "close") {
      return options.close("focus-out", { event, focus: false })
    }
    const list = tabbables(popup)
    const stops = composedTabbables(popup)
    const first = stops[0]
    const last = stops.at(-1)
    const active = activeElement()
    const atStart = !first || active === first || active === popup
    const atEnd = !last || active === last
    // The browser visits every positive tabindex in the page before the rest,
    // so the trap steps onto and off them itself. Between the others, and into
    // shadow roots, Tab moves natively.
    const ahead = mode === "trap" ? positiveTabStops(list, popup) : []
    if (ahead.length) {
      const order = [...ahead, ...list.filter((el) => !ahead.includes(el))]
      const index = order.indexOf(active as HTMLElement)
      const next =
        active === popup
          ? order.at(event.shiftKey ? -1 : 0)
          : order.at((index + (event.shiftKey ? -1 : 1)) % order.length)
      const crossing =
        ahead.includes(active as HTMLElement) ||
        (!!next && ahead.includes(next))
      const shadow = active?.shadowRoot
      const entersShadow =
        !event.shiftKey && !!shadow && tabbables(shadow).length > 0
      if (active !== popup && (index < 0 || !crossing || entersShadow)) {
        return
      }
      event.preventDefault()
      next?.focus({ preventScroll: true })
      return
    }
    if (mode === "trap") {
      if (event.shiftKey ? atStart : atEnd) {
        event.preventDefault()
        ;((event.shiftKey ? last : first) ?? popup).focus({
          preventScroll: true,
        })
        return
      }
      // WebKit and Firefox skip a radio group whose checked radio is behind
      // the popup, so the trap steps into such a group itself.
      const index = list.indexOf(active as HTMLElement)
      const next =
        index < 0 ? undefined : list[index + (event.shiftKey ? -1 : 1)]
      const group =
        next && !(next as HTMLInputElement).checked ? radioGroup(next) : []
      if (
        group.some((radio) => radio.checked) &&
        !group.includes(active as HTMLInputElement)
      ) {
        event.preventDefault()
        next?.focus({ preventScroll: true })
        return
      }
      // Safari's default Tab moves only between text fields, so from the last
      // one it skips the buttons after it and lands on the body.
      setTimeout(() => {
        const now = activeElement(popup.ownerDocument)
        if (
          self.shown?.el === popup &&
          !(
            now &&
            (composedContains(popup, now) ||
              (!!self.layer && layerContains(self.layer, now)))
          )
        ) {
          ;((event.shiftKey ? last : first) ?? popup).focus({
            preventScroll: true,
          })
        }
      })
      return
    }
    // Without a trigger, Tab goes on from what had focus, where focus returns.
    const trigger =
      options.trigger() ?? (self.before?.isConnected ? self.before : undefined)
    if (!trigger) {
      return
    }
    if (event.shiftKey && atStart) {
      event.preventDefault()
      trigger.focus({ preventScroll: true })
    } else if (!event.shiftKey && atEnd) {
      const next = nextTabbable(trigger, popup)
      if (!next) {
        return
      }
      event.preventDefault()
      next.focus()
    }
  }

  // Closes a popup that's in the page: it animates out, then hides, and
  // focus goes back as `mode` says.
  function exit(
    el: HTMLElement,
    closed: PopupClose<Reason> | undefined,
    mode: ReturnMode,
    from: typeof self.upstream,
    range: ReturnType<typeof readCaret> | undefined
  ) {
    // Focus on the body belongs to no one, like in Safari, where pressing a
    // button doesn't focus it. Focus in a popup nested under this one counts as
    // inside, and so does focus in a shadow root inside it.
    const active = activeElement()
    const trigger = options.trigger()
    const hadFocus =
      !active ||
      active === el.ownerDocument.body ||
      composedContains(el, active) ||
      (!!self.layer &&
        layerContains(self.layer, active) &&
        !(trigger && composedContains(trigger, active)))
    options.onOpenChange?.(false, closed)
    self.bound?.config.onClose?.()
    const order = layerCount()
    // Read before the exit, which unbinds content with nothing to animate at once.
    const setting = options.finalFocus?.() ?? "trigger"
    const exiting = [el, ...(self.shown?.backdrop ? [self.shown.backdrop] : [])]
    // The framework renders `data-closed` after this, too late for exit
    // keyframes keyed on it, so it's written here first.
    exiting.forEach((target) => writeOpen(target, false))
    let ended = false
    const stop = animateOutTogether(exiting, () => {
      ended = true
      stopExit = undefined
      store.set({ mounted: false } as Partial<State>)
      hide()
      self.complete(false, closed)
    })
    // An exit with nothing to animate has finished: a cleanup kept for it
    // would hold the closed content until the next open.
    if (!ended) {
      stopExit = stop
    }
    releaseInert?.()
    releaseInert = undefined
    releaseWatcher?.()
    releaseWatcher = undefined
    if (!mode || !hadFocus) {
      return
    }
    if (mode === true) {
      const back = (setting: PopupFocusTarget) => {
        returnFocus(el, from, false, range, setting)
        // What focus went back to can leave as the framework renders the close,
        // like the row a confirm dialog's action removes. The chain goes on then.
        const target = activeElement()
        setTimeout(() => {
          if (
            target &&
            !target.isConnected &&
            focusIsLost() &&
            !openedSince(order)
          ) {
            returnFocus(el, from, false, undefined, setting)
          }
        })
      }
      // Closed by the app's options, the content's props from the same change
      // can arrive after them, so a new `finalFocus` is read once they have.
      if (isHandingOver()) {
        queueMicrotask(() => {
          if (!openedSince(order)) {
            back(options.finalFocus?.() ?? setting)
          }
        })
      } else {
        back(setting)
      }
      return
    }
    if (mode === "unless-moved") {
      queueMicrotask(() => {
        const now = activeElement()
        const moved =
          !!now && now !== el.ownerDocument.body && !composedContains(el, now)
        if (!moved && !openedSince(order)) {
          returnFocus(el, from, false, range, setting)
        }
      })
      return
    }
    const settle = () => {
      off()
      clearTimeout(fallback)
      setTimeout(() => {
        const active = activeElement()
        if (!active || active === el.ownerDocument.body) {
          returnFocus(el, from, false, range, setting)
        }
      })
    }
    const off = on(window, "pointerup", settle, { capture: true })
    const fallback = setTimeout(settle, 1000)
  }

  return {
    bound(el: HTMLElement) {
      if (!store.get().mounted) {
        return
      }
      // Vue mounts a moved part's new element before the old one lets go.
      if (self.shown && self.shown.el !== el) {
        hide()
      }
      show(true)
    },
    // `setting` is where focus goes, read while the content's props were there.
    unbound(el: HTMLElement, setting: PopupFocusTarget) {
      if (self.shown?.el === el) {
        // Some frameworks remove the element first, and its focus is on the body by now.
        const active = activeElement()
        const held =
          store.get().open &&
          behavior.movesFocus &&
          !self.quiet &&
          (!active ||
            active === el.ownerDocument.body ||
            composedContains(el, active))
        const from = self.upstream
        hide()
        // Removed from the page while open, like a dialog rendered only
        // while it's open, focus goes back to what opened it. New content
        // in its place keeps it, and what replaced the opener isn't a neighbour.
        if (held) {
          const range = self.caret
          self.caret = undefined
          queueMicrotask(() => {
            if (!self.bound && !el.isConnected && focusIsLost()) {
              returnFocus(el, from, true, range, setting)
            }
          })
        }
      }
    },
    reopening() {
      stopExit?.()
      stopExit = undefined
      // Reopened while animating out, before the framework rendered the close,
      // its next render sees nothing to change.
      if (self.shown) {
        for (const part of [self.shown.el, self.shown.backdrop]) {
          if (part) {
            writeOpen(part, true)
          }
        }
      }
    },
    // Reopened while animating out, it attaches again: the close already let
    // go of the inert page and the close watcher, and focus has to move in.
    // Content that binds as it mounts has attached by now, so only once.
    reshow(exiting: boolean) {
      if (exiting) {
        hide()
      }
      show()
    },
    closing() {
      if (self.layer) {
        markClosed(returnTarget())
      }
    },
    exit,
    keydown,
    triggerKeydown(event: KeyboardEvent) {
      const popup = self.shown?.el
      if (
        event.key !== "Tab" ||
        event.shiftKey ||
        !popup ||
        !store.get().open
      ) {
        return
      }
      if (tabMode() !== "flow") {
        return
      }
      event.preventDefault()
      ;(composedTabbables(popup)[0] ?? popup).focus({ preventScroll: true })
    },
    initialFocus,
    place: () => place?.(),
    checkPlacement: () => checkPlacement?.(),
    updateModal: () => remodal?.(),
    backdrop(backdrop: HTMLElement) {
      if (!self.shown || self.shown.backdrop === backdrop) {
        return () => {}
      }
      const { el } = self.shown
      const host = self.bound?.config.host?.() ?? el
      const inline = !!self.bound?.config.inline
      self.shown.backdrop = backdrop
      const stop = showBackdrop(backdrop, inline)
      const active = activeElement()
      if (!inline) {
        try {
          host.hidePopover()
          host.showPopover()
        } catch {}
      }
      // Hiding sends focus back to where it was before. Put it back.
      if (active && active !== activeElement()) {
        active.focus({ preventScroll: true })
      }
      const release = self.layer?.keep?.(backdrop)
      return () => {
        release?.()
        stop()
        if (self.shown?.backdrop === backdrop) {
          self.shown.backdrop = undefined
        }
        hideBackdrop(backdrop)
      }
    },
  }
}

export { showPopup }
