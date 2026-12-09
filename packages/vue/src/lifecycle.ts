import {
  callWithErrorHandling,
  ErrorCodes,
  Fragment,
  getCurrentInstance,
  getCurrentScope,
  onActivated,
  onDeactivated,
  queuePostFlushCb,
  shallowRef,
  watch,
  type ComponentInternalInstance,
  type ComponentPublicInstance,
  type ShallowRef,
  type SuspenseBoundary,
} from "vue"

// Vue marks only a cached page's root as deactivated, so a component made
// while its page is away, like a dialog a controller opens, looks up.
function inDeactivatedPage(instance: ComponentInternalInstance | null) {
  for (let current = instance; current; current = current.parent) {
    if (current.isDeactivated) {
      return true
    }
  }
  return false
}

// Only a <KeepAlive> above calls activated and deactivated hooks, and each
// one registered looks through every component above, so a tree without one
// registers none.
function underKeepAlive(instance: ComponentInternalInstance | null) {
  for (let current = instance?.parent; current; current = current.parent) {
    if ((current.type as { __isKeepAlive?: boolean }).__isKeepAlive) {
      return true
    }
  }
  return false
}

/** Whether a `<KeepAlive>` keeps the component's page away, as a ref. Call in `setup`. */
function useKeptAway() {
  const isAway = shallowRef(inDeactivatedPage(getCurrentInstance()))
  onDeactivated(() => (isAway.value = true))
  onActivated(() => (isAway.value = false))
  return isAway
}

type PartRef = (el: HTMLElement | null) => void

let pending: (() => void)[] | null = null

// Vue hands refs over children first, before it inserts the new subtree, so
// a part binds the first time after Vue's flush, in the order Vue gave.
function bindAfterFlush(bind: () => void) {
  if (pending) {
    pending.push(bind)
    return
  }
  const binds = (pending = [bind])
  // The id Vue gives its own template refs: before mounted hooks, and within
  // a flush already running, like a deferred Teleport's.
  const flush = () => {
    pending = null
    binds.forEach((next) => next())
  }
  queuePostFlushCb(Object.assign(flush, { id: -1 }))
}

// A component whose root is a fragment, like a `<slot>`, has an empty text
// node for its `$el` unless it exposes one. The part's element is then the
// one in the fragment that got the part's `data-slot`, or the first one.
function elementOf(value: unknown) {
  if (!value || typeof value !== "object" || !("$el" in value)) {
    return value as HTMLElement | null
  }
  const { $el, $ } = value as ComponentPublicInstance
  if ($el?.nodeType === Node.ELEMENT_NODE) {
    return $el as HTMLElement
  }
  let tree = $.subTree
  while (tree.component) {
    tree = tree.component.subTree
  }
  if (tree.type !== Fragment) {
    return $el as HTMLElement | null
  }
  const slot = $.vnode.props?.["data-slot"]
  let first: HTMLElement | null = null
  for (
    let node = tree.el;
    node && node !== tree.anchor;
    node = node.nextSibling
  ) {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      continue
    }
    if (node.getAttribute("data-slot") === slot) {
      return node as HTMLElement
    }
    first ??= node as HTMLElement
  }
  return first
}

/**
 * Binds an instance's parts to their elements as Vue hands them over, and
 * lets go of the page while a `<KeepAlive>` keeps the component away, so a
 * cached open dialog stops locking scroll, then binds them again, its state
 * kept. Returns the ref to give each part's element.
 */
function useBindings() {
  const bound = new Map<PartRef, HTMLElement>()
  const scope = getCurrentScope()
  const kept = underKeepAlive(getCurrentInstance())
  // A browser takes a popover out of the top layer when it moves, so a popup
  // binds only once Vue has moved it back, after the page updates. The watcher
  // is made on the first KeepAlive transition, so other trees pay for none.
  let isReleased = kept && inDeactivatedPage(getCurrentInstance())
  let isAway: ShallowRef<boolean> | undefined
  const setAway = (next: boolean) => {
    if (!isAway) {
      const state = shallowRef(isReleased)
      isAway = state
      const setup = () =>
        watch(
          state,
          () => {
            isReleased = state.value
            bound.forEach((el, ref) => ref(isReleased ? null : el))
          },
          { flush: "post" }
        )
      if (scope) {
        scope.run(setup)
      } else {
        setup()
      }
    }
    isAway.value = next
  }
  if (kept) {
    onDeactivated(() => setAway(true))
    onActivated(() => setAway(false))
  }
  // Cached, so a part's ref stays the same across renders and Vue never
  // detaches it. One per component rendering the part, since a part can move
  // to another component in one update, like a command whose group is keyed
  // by its index. Vue mounts the new one before it unmounts the old one.
  const refs = new WeakMap<object, WeakMap<PartRef, (el: unknown) => void>>()
  // Vue never calls a ref it swapped out with null, so a part keyed anew on
  // the same element, like a label given another id, lets go of the old one.
  const held = new WeakMap<HTMLElement, Map<string, PartRef>>()
  const outside = {}
  return (ref: PartRef, slot: string) => {
    const instance = getCurrentInstance()
    const owner = instance ?? outside
    let own = refs.get(owner)
    if (!own) {
      refs.set(owner, (own = new WeakMap()))
    }
    let wrapped = own.get(ref)
    if (wrapped) {
      return wrapped
    }
    // Vue's own types leave the instance's Suspense out, though it's there.
    const suspense = (owner as { suspense?: SuspenseBoundary | null }).suspense
    // The element this component handed over.
    let mine: HTMLElement | null = null
    const bindMine = () => {
      const el = mine
      // Vue's post-flush loop calls jobs bare, so a bind that throws would
      // skip the app's error handler and stop every job after it.
      if (!isReleased && el && bound.get(ref) === el) {
        callWithErrorHandling(ref, instance, ErrorCodes.FUNCTION_REF, [el])
      }
    }
    wrapped = (value) => {
      // Components hand refs their instance. Parts need the element.
      const el = elementOf(value)
      if (!el) {
        const last = mine
        mine = null
        // Another component's element took the part since, so it stays bound.
        if (bound.get(ref) !== last) {
          return
        }
        bound.delete(ref)
        return ref(null)
      }
      // Vue calls a ref again on every update. Handing back the same element
      // doesn't take the part from another component's element that has it,
      // like a second title, or the two would trade it on every render.
      if (mine === el && bound.has(ref) && bound.get(ref) !== el) {
        return
      }
      let slots = held.get(el)
      if (!slots) {
        held.set(el, (slots = new Map()))
      }
      const previous = slots.get(slot)
      slots.set(slot, ref)
      if (previous && previous !== ref && bound.get(previous) === el) {
        bound.delete(previous)
        if (!isReleased) {
          previous(null)
        }
      }
      const isFirst = mine !== el
      mine = el
      bound.set(ref, el)
      if (isReleased) {
        return
      }
      // Vue calls refs as it renders, and a Suspense renders its pending
      // branch off the page, where a popup can't open. Its elements bind with
      // the effects Vue holds back until the branch shows.
      if (suspense?.pendingBranch) {
        suspense.effects.push(() => bound.get(ref) === el && ref(el))
      } else if (isFirst) {
        bindAfterFlush(bindMine)
      } else {
        ref(el)
      }
    }
    own.set(ref, wrapped)
    return wrapped
  }
}

export { useBindings, useKeptAway }
