import {
  afterRenderEffect,
  APP_ID,
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  ErrorHandler,
  inject,
  Injectable,
  NgZone,
  Sanitizer,
  SecurityContext,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  ViewContainerRef,
  type EmbeddedViewRef,
  type Signal,
} from "@angular/core"
import type {
  Attrs,
  OptionsOf,
  PartAttributes,
  Primitive,
  PropsOf,
  SlotName,
  StateOf,
  TypesOf,
} from "@ui-sdk/core"
import {
  applyRenderAttrs,
  attrs as partAttrs,
  bind,
  conditional,
  partState,
  portalTarget,
  present as isPresent,
  releaseAttrs,
  renderedAt,
  sameSlotState,
  selectedKeys,
  subscribe,
  takeOwnId,
  type Feature,
} from "@ui-sdk/core/renderer"

// One counter per app, so ids match between the server and the browser and a
// server never shares one across requests.
@Injectable({ providedIn: "root" })
class Ids {
  readonly #app = inject(APP_ID)
  #count = 0

  next() {
    return `ui-sdk-${this.#app}-${this.#count++}`
  }
}

// Angular renders a frame after a change. A part that comes or goes renders
// in the task that changed it, so a key pressed right after a press that
// opened a popup reaches the popup.
@Injectable({ providedIn: "root" })
class Renders {
  readonly #app = inject(ApplicationRef)
  readonly #errors = inject(ErrorHandler)
  readonly #zone = inject(NgZone)
  // Zone.js renders once what ran in Angular's zone is done, microtasks too.
  readonly #zoned = this.#zone instanceof NgZone
  #queued = false

  soon() {
    if (this.#queued) {
      return
    }
    this.#queued = true
    if (this.#zoned) {
      this.#zone.run(() => queueMicrotask(() => (this.#queued = false)))
      return
    }
    queueMicrotask(() => {
      this.#queued = false
      if (this.#app.destroyed) {
        return
      }
      // `tick()` throws what a template threw, where Angular's own renders
      // hand it to the app's error handler.
      try {
        this.#app.tick()
      } catch (error) {
        this.#errors.handleError(error)
      }
    })
  }

  // Core calls back from its own listeners, outside Angular's zone. With
  // Zone.js the callback runs inside it, and a microtask holds the render
  // until core is done with the event.
  call<Result>(callback: () => Result, changes: boolean) {
    if (this.#zoned) {
      return this.#zone.run(() => {
        queueMicrotask(() => {})
        return callback()
      })
    }
    const result = callback()
    // A parent writes a bound value as the change emits, and the input
    // follows once Angular renders: in this task, before the next event.
    if (changes) {
      this.soon()
    }
    return result
  }
}

const CALLBACK = /^(?:action$|on[A-Z])/

// Tearing down can still report a change, like a highlight that's lost its
// item, and by then the directive's outputs are destroyed too.
function calling<Props extends object>(
  renders: Renders,
  props: Props,
  gone: () => boolean
) {
  const given = props as Record<string, unknown>
  let next = given
  for (const [key, value] of Object.entries(given)) {
    if (typeof value === "function" && CALLBACK.test(key)) {
      next = next === given ? { ...given } : next
      const changes = key.endsWith("Change")
      next[key] = (...args: unknown[]) =>
        gone() ? undefined : renders.call(() => value(...args), changes)
    }
  }
  return next as Props
}

// An id for a part that needs one and wasn't given a value, like an accordion's item.
const useId = () => inject(Ids).next()

/**
 * What `usePrimitive` returns, and what a root directive holds for its parts.
 * @experimental
 */
type PrimitiveHandle<P extends Primitive> = {
  /** The core instance, made the first time something reads it. */
  readonly instance: ReturnType<P>
  /** The methods its definition declares, like Tabs' `setValue`. */
  readonly api: TypesOf<P>["api"]
}

/**
 * Creates the instance for a root directive's life. Call it in a field
 * initializer. `options` is read in an effect, so the inputs it reads stay
 * in sync.
 * @experimental
 */
function usePrimitive<P extends Primitive>(
  primitive: P,
  options: () => OptionsOf<P>
) {
  const id = inject(Ids).next()
  const renders = inject(Renders)
  let instance: ReturnType<P> | undefined
  const features = new Set<Feature>()
  // Inputs arrive after the constructor, so the instance waits for a reader.
  let destroyed = false
  const whileAlive = (given: OptionsOf<P>) =>
    calling(renders, { ...given, id }, () => destroyed)
  // Angular evaluates a class binding on the root's own element before it
  // sets the inputs. A state read there makes the instance without a bound
  // default, which only the first options can set, so it's made again.
  let early: Record<string, unknown> | undefined
  let synced = false
  const remade = signal(0)
  const make = () => {
    if (!instance) {
      const first = untracked(options)
      early = synced ? undefined : first
      instance = primitive(whileAlive(first)) as ReturnType<P>
      features.forEach((feature) => instance?.use(feature))
    }
    return instance
  }
  effect(() => {
    const next: Record<string, unknown> = options()
    untracked(() => {
      const before = early
      early = undefined
      synced = true
      if (
        before &&
        Object.keys(next).some(
          (key) =>
            key.startsWith("default") && !Object.is(next[key], before[key])
        )
      ) {
        instance?.destroy()
        instance = undefined
        remade.update((count) => count + 1)
      }
      make().setOptions(whileAlive(next as OptionsOf<P>))
    })
  })
  inject(DestroyRef).onDestroy(() => {
    destroyed = true
    instance?.destroy()
  })
  const handle: PrimitiveHandle<P> = {
    get instance() {
      remade()
      return make()
    },
    get api() {
      remade()
      return make().api as TypesOf<P>["api"]
    },
  }
  adding.set(handle, (feature) => {
    features.add(feature)
    instance?.use(feature)
  })
  primitives.set(handle, primitive)
  const given = untracked(giving)?.find(primitive)
  if (given) {
    givenTo.set(handle, given)
  }
  return handle
}

// The function a `providePartAttributes` around each root gave, which its
// parts ask their owner for, so a trigger outside the root gets it too.
const givenTo = new WeakMap<object, PartAttributes>()
const primitives = new WeakMap<object, Primitive>()

// How parts find and write what `providePartAttributes` gives, set by its
// module, so a page that never calls it ships none of that code.
type Giving = {
  find: (primitive: Primitive) => PartAttributes | null
  apply: (
    el: HTMLElement,
    attributes: Record<string, unknown>,
    channel: string
  ) => void
}
const giving = signal<Giving | undefined>(undefined)
const startGiving = (next: Giving) => untracked(giving) || giving.set(next)

// The instance's whole state as a signal, for what no part's state carries,
// like the items a data list renders.
function useStore<P extends Primitive>(owner: PrimitiveHandle<P>) {
  const changes = signal(0)
  effect((onCleanup) =>
    onCleanup(
      owner.instance.subscribe(() => changes.update((count) => count + 1))
    )
  )
  return computed(
    () => {
      changes()
      return owner.instance.get() as TypesOf<P>["state"]
    },
    { equal: () => false }
  )
}

const adding = new WeakMap<object, (feature: Feature) => void>()

// Adds the feature that ships a part's slot, like a menu's checkbox items,
// before the part reads it. The instance may not exist yet.
function useFeature(owner: PrimitiveHandle<any>, feature: Feature) {
  adding.get(owner)?.(feature)
}

const sameState = (a: object, b: object) => {
  const keys = Object.keys(a)
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) =>
      sameSlotState(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key]
      )
    )
  )
}

// The first part of a slot keeps core's own key, so the ids other parts point
// at before anything binds, like a field label's, are the ones it renders.
// Another part of that slot, like a dialog's second Close, takes its own.
const lone = new WeakMap<object, Map<string, string>>()

function claim(instance: object, slot: string, holder: string) {
  const slots = lone.get(instance) ?? new Map<string, string>()
  lone.set(instance, slots)
  if (!slots.has(slot)) {
    slots.set(slot, holder)
  }
  return slots.get(slot) === holder
}

function release(instance: object, slot: string, holder: string) {
  const slots = lone.get(instance)
  if (slots?.get(slot) === holder) {
    slots.delete(slot)
  }
}

// How readily each part on an element gives its `data-slot` to another, like
// a toolbar button on a menu trigger. The element keeps the slot of the part
// that yields least, as the part React's `render` names keeps it.
const slotRanks = new WeakMap<Node, number[]>()

const outranked = (host: Node, rank: number) =>
  rank > Math.min(...(slotRanks.get(host) ?? [rank]))

const withoutSlot = (attrs: Attrs) => {
  const rest = { ...attrs }
  delete rest["data-slot"]
  return rest
}

// What the part that outranks the rest on an element last wrote. Where both
// write an attribute, the element shows its value, as React's `render` gives
// the part it names.
const leading = new WeakMap<Node, Attrs>()

const yielding = (host: Node, attrs: Attrs) => {
  const lead = leading.get(host)
  const rest = withoutSlot(attrs)
  for (const name in rest) {
    if (
      name !== "tabindex" &&
      lead?.[name] !== undefined &&
      rest[name] !== undefined
    ) {
      rest[name] = lead[name]
    }
  }
  return rest
}

// A tab index goes to the leading part that roves, if any does, so a toolbar
// button's tab stop wins over the `0` a menu trigger gives a non-native element.
const rovingRanks = new WeakMap<Node, number[]>()
const tabStops = new WeakMap<Node, string>()

function tabStopOf(host: Node, rank: number, roving: boolean, attrs: Attrs) {
  const tabindex = attrs["tabindex"]
  const rovers = rovingRanks.get(host) ?? []
  const keeps = rovers.length
    ? roving && rank <= Math.min(...rovers)
    : !outranked(host, rank)
  if (keeps && tabindex !== undefined) {
    tabStops.set(host, tabindex)
  }
  return keeps || tabindex === undefined
    ? tabindex
    : (tabStops.get(host) ?? tabindex)
}

const SAFE_URL = /^(?!javascript:)(?:[a-z\d+.-]+:|[^&:/?#]*(?:[/?#]|$))/i

// Core writes an `href` itself, so it gets the check Angular gives an `[href]`
// binding: `javascript:` and a malformed scheme get `unsafe:` in front. An
// app's own `Sanitizer` decides instead, when it provides one.
function checked(attrs: Attrs, sanitizer: Sanitizer | null) {
  const href = attrs["href"]
  if (href === undefined) {
    return attrs
  }
  const safe = sanitizer
    ? (sanitizer.sanitize(SecurityContext.URL, href) ?? "")
    : SAFE_URL.test(href)
      ? href
      : `unsafe:${href}`
  return safe === href ? attrs : { ...attrs, href: safe }
}

// A second part on the same element, like a field's control part on a
// switch: its attributes merge into the element's own part and it binds too.
type Joined = {
  part: () => Parameters<typeof partAttrs>[0] | undefined
  merge: (own: Attrs, joined: Attrs) => Attrs
}

/**
 * Where a popup renders: an element to move into, or nothing to stay in place.
 * @experimental
 */
type PopupContainer = Element | DocumentFragment | null | undefined

/**
 * What `usePart` takes after the props.
 * @experimental
 */
type PartOptions = {
  /** A field's control part for the same element, from `useFieldControl`. */
  joined?: Joined
  /** Moves the element into a container while the part is present. `false` keeps it in place. */
  portal?: () => PopupContainer | false
  /** A popup's `viewport` part. While it's present, the element sits in a full-screen element made for it, which is what moves into the container. */
  viewport?: () => Parameters<typeof partAttrs>[0] | undefined
  /** A popup's `header` part. While it's present, an element made for it sits at the element's top, and `record` hears which. */
  header?: {
    part: () => Parameters<typeof partAttrs>[0] | undefined
    record: (el: HTMLElement | null) => void
  }
  /** For a slot whose elements are one part, like a rating's stars: each renders it with its own props. */
  shared?: boolean
}

// A sheet's viewport around a `*` part's view. Angular renders it, so it's in
// server HTML and hydration finds the view inside it.
@Component({
  selector: "div",
  template: "<ng-container #slot />",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Viewport {
  readonly slot = viewChild.required("slot", { read: ViewContainerRef })
}

// What an element shows while the component it belongs to isn't on the page yet.
type Plain = () => Attrs

// Binds an element to a part of whichever component `ownerOf` names now. With
// none yet, like a trigger whose dialog hasn't mounted, the element is plain.
function bindPart<P extends Primitive, S extends SlotName<P>>(
  ownerOf: () => PrimitiveHandle<P> | undefined,
  slot: S,
  props: () => PropsOf<P, S>,
  { joined, portal, viewport, header, shared }: PartOptions,
  plain?: Plain,
  unsettled?: StateOf<P, S>,
  rank = 0,
  roving = false,
  outside = false
) {
  const host =
    inject<ElementRef<HTMLElement | Comment>>(ElementRef).nativeElement
  slotRanks.set(host, [...(slotRanks.get(host) ?? []), rank])
  if (roving) {
    rovingRanks.set(host, [...(rovingRanks.get(host) ?? []), rank])
  }
  const template = inject(TemplateRef, { optional: true })
  if (!template && host.nodeType !== 1) {
    throw new Error(
      `The "${slot}" part needs an element. Put its directive on one, not on an <ng-container>.`
    )
  }
  const container = template ? inject(ViewContainerRef) : undefined
  const own = inject(Ids).next()
  const renders = inject(Renders)
  const sanitizer = inject(Sanitizer, { optional: true })
  const channel = `render:${own}`
  let claimed: { instance: object; lone: boolean } | undefined
  // Angular evaluates a class binding on the part's own element before it sets
  // the inputs, and reading a required one throws until then.
  const settled = signal(!unsettled)
  const ready = () => {
    try {
      untracked(() => (ownerOf()?.instance, props()))
      return true
    } catch {
      return false
    }
  }
  let mine: PropsOf<P, S> | undefined
  // Core keeps one part per key and gives it the new props, so the same
  // object comes back and only this computed can say that it changed.
  const part = computed(
    () => {
      const instance = ownerOf()?.instance
      if (!instance) {
        return undefined
      }
      const given = calling(renders, props(), () => destroyed) as PropsOf<
        P,
        S
      > & {
        id?: string
        value?: unknown
      }
      if (shared) {
        mine = given
      }
      if (shared || given.value !== undefined || given.id !== undefined) {
        return instance.part(slot, given)
      }
      if (claimed?.instance !== instance) {
        if (claimed?.lone) {
          release(claimed.instance, slot, own)
        }
        claimed = { instance, lone: claim(instance, slot, own) }
      }
      return instance.part(slot, claimed.lone ? given : { ...given, id: own })
    },
    { equal: () => false }
  )
  // Another element of a shared part rendered it last, with its own props.
  const asMine = <Current extends { props: unknown } | undefined>(
    current: Current
  ) => {
    if (mine && current && current.props !== mine) {
      ownerOf()?.instance.part(slot, mine)
    }
    return current
  }
  const keyed = computed(() => part())
  const selection = computed(() => {
    const current = part()
    return current && selectedKeys(current)
  })
  const element = signal(template ? null : (host as HTMLElement))
  // Inside its root, a part takes the nearest provider above it, like one a
  // toast's own component provides. One outside takes its root's.
  const first = outside ? undefined : untracked(ownerOf)
  const primitive = first && primitives.get(first)
  const near = primitive && untracked(giving)?.find(primitive)
  // A part outside its root may be made before the root's provider is loaded.
  if (outside || untracked(giving)) {
    effect(() => {
      const give = giving()
      const el = element()
      const owner = ownerOf()
      const given = near || (owner && givenTo.get(owner))
      const attributes = given ? given(slot, {}) : {}
      if (give && el) {
        untracked(() => give.apply(el, attributes, `${channel}:given`))
      }
    })
  }
  const changes = signal(0)
  const stateChanges = signal(0)
  // What `let` reads in the `*` form, like `*uiDialogContent="let dialog"`.
  const context = {
    get $implicit() {
      return state()
    },
  }
  let view: EmbeddedViewRef<unknown> | undefined
  let inPage = false
  // A view created after the first render has no content until Angular
  // renders it, and core measures content when it binds.
  let fresh = false
  let shown = false
  let destroyed = false
  let bound:
    | {
        el: HTMLElement
        part: unknown
        joined: unknown
        framed: boolean
        unbind: () => void
      }
    | undefined
  let moved: { el: HTMLElement; home: Comment } | undefined
  let frame: HTMLElement | undefined
  let shell: HTMLElement | undefined
  let top: HTMLElement | undefined

  // A sheet's header, where an input moves while its popup is one.
  const head = (el: HTMLElement | undefined) => {
    const current = el && header?.part()
    if (!el || !current || !isPresent(current)) {
      if (top) {
        header?.record(null)
        top.remove()
        top = undefined
      }
      return
    }
    top ??= el.ownerDocument.createElement("div")
    applyRenderAttrs(top, partAttrs(current), `${channel}:header`)
    if (top.parentNode !== el) {
      el.prepend(top)
      header?.record(top)
    }
  }

  const goHome = (back = true) => {
    const current = moved
    moved = undefined
    if (!current) {
      return
    }
    if (back && current.home.isConnected) {
      current.home.before(current.el)
    } else {
      current.el.remove()
    }
    current.home.remove()
    if (frame && !frame.hasChildNodes()) {
      frame.remove()
    }
  }

  // Presented as a sheet, a popup sits in a full-screen element, which goes
  // where the popup would have: into its container, or in place.
  const framing = () => {
    const wrapper = viewport?.()
    return wrapper && isPresent(wrapper) ? wrapper : undefined
  }
  const isFramed = () => !!framing()

  const frameIn = (
    el: HTMLElement,
    target: Element | DocumentFragment | null
  ) => {
    const wrapper = framing()
    if (!wrapper) {
      return undefined
    }
    frame ??= el.ownerDocument.createElement("div")
    applyRenderAttrs(frame, partAttrs(wrapper), `${channel}:viewport`)
    const anchor = moved?.el === el ? moved.home : el
    if (frame.parentNode !== (target ?? anchor.parentNode)) {
      if (target) {
        target.append(frame)
      } else {
        anchor.before(frame)
      }
    }
    return frame
  }

  const unbind = () => {
    const current = bound
    bound = undefined
    current?.unbind()
  }

  // A popup moves into its container once it's in the page, and goes back
  // before it stops being present, so Angular finds it where it rendered it.
  const move = (el: HTMLElement) => {
    const wanted = portal?.()
    const container = wanted === false ? null : portalTarget(wanted)
    const target = shell ? container : (frameIn(el, container) ?? container)
    const moving = shell ?? el
    // A part binds again where it lands, as it does when another framework
    // renders it there: an input takes focus back in a sheet's header.
    if (moved && (moved.el !== moving || moving.parentNode !== target)) {
      unbind()
      goHome()
    }
    if (!target || moving.parentNode === target) {
      return
    }
    unbind()
    const home = el.ownerDocument.createComment("")
    moving.before(home)
    target.append(moving)
    renderedAt(moving, () => home)
    moved = { el: moving, home }
  }

  // Core writes the attributes and binds the element itself, so a state
  // change reaches the page without change detection.
  const sync = (rendering = true) => {
    const el = untracked(element)
    if (!el || destroyed) {
      return
    }
    const current = asMine(untracked(part))
    if (!current) {
      unbind()
      goHome()
      if (plain) {
        const attrs = untracked(plain)
        applyRenderAttrs(
          el,
          outranked(host, rank) ? withoutSlot(attrs) : attrs,
          channel
        )
      } else if (shown) {
        releaseAttrs(el, channel)
      }
      shown = false
      return
    }
    const present = isPresent(current)
    const other = joined && untracked(joined.part)
    const merged = checked(
      other
        ? joined.merge(partAttrs(current), partAttrs(other))
        : partAttrs(current),
      sanitizer
    )
    const yields = outranked(host, rank)
    const shared = (slotRanks.get(host)?.length ?? 0) > 1
    if (!yields && shared) {
      leading.set(host, merged)
    }
    const kept = yields ? yielding(host, merged) : merged
    const attrs = shared
      ? { ...kept, tabindex: tabStopOf(host, rank, roving, merged) }
      : kept
    if (present) {
      if (
        attrs["hidden"] === undefined &&
        (conditional(current) || "hidden" in attrs)
      ) {
        el.removeAttribute("hidden")
      }
      applyRenderAttrs(el, attrs, channel)
      // A bare `disabled` in the template stays on the element, where it
      // would take a part that's disabled but focusable out of the tab order.
      // A part that's only blocked, like a Close, leaves the app's alone.
      if (
        attrs["aria-disabled"] === "true" &&
        attrs["disabled"] === undefined &&
        (partState(current) as { disabled?: boolean }).disabled === true
      ) {
        el.removeAttribute("disabled")
      }
    } else {
      if (shown) {
        applyRenderAttrs(el, attrs, channel)
      }
      el.setAttribute("hidden", "")
      if (attrs["data-slot"]) {
        el.setAttribute("data-slot", attrs["data-slot"])
      }
    }
    shown = present
    const wrapper = shell && untracked(framing)
    if (shell && wrapper) {
      applyRenderAttrs(shell, partAttrs(wrapper), `${channel}:viewport`)
    }
    // A part that left stays bound until Angular renders, as it does where a
    // framework unmounts it, so what replaces it mounts in the same pass.
    if (bound && !present && !rendering) {
      renders.soon()
      return
    }
    const framed = untracked(isFramed)
    const reframed = !!bound && bound.framed !== framed
    if (
      bound &&
      (!present ||
        bound.el !== el ||
        bound.part !== current ||
        bound.joined !== other ||
        reframed)
    ) {
      unbind()
    }
    // An element kept in the page binds again inside its viewport, which is
    // the popover now.
    if (reframed) {
      el.removeAttribute("popover")
    }
    if (!present) {
      goHome()
    }
    if (header) {
      untracked(() => head(inPage && present ? el : undefined))
    }
    if (inPage && present && !fresh) {
      if (portal || viewport) {
        untracked(() => move(el))
      }
      if (!bound) {
        const binding = {
          el,
          part: current,
          joined: other,
          framed,
          unbind: () => {},
        }
        bound = binding
        const unbindOwn = bind(current, el)
        const unbindOther = other && bind(other, el)
        binding.unbind = () => {
          unbindOther?.()
          unbindOwn()
        }
      }
    }
  }

  const render = () => {
    if (!template || !container) {
      return
    }
    const current = untracked(part)
    // With no component yet, the element renders plain.
    const present = current ? isPresent(current) : true
    // A popup that turns into a sheet, like a select's list on its first
    // touch, renders again, so nothing of the popover stays on it.
    if (present && view && !!shell !== isFramed()) {
      unbind()
      head(undefined)
      goHome()
      container.clear()
      view = undefined
      shell = undefined
      shown = false
    }
    if (present && !view) {
      const framed = isFramed()
        ? container.createComponent(Viewport)
        : undefined
      shell = framed?.location.nativeElement
      view = (framed?.instance.slot() ?? container).createEmbeddedView(
        template,
        context
      )
      fresh = true
      const root = view.rootNodes.find(
        (node: Node): node is HTMLElement => node.nodeType === 1
      )
      element.set(root ?? null)
    } else if (!present && view) {
      unbind()
      head(undefined)
      goHome()
      container.clear()
      view = undefined
      shell = undefined
      shown = false
      element.set(null)
    }
  }

  effect((onCleanup) => {
    untracked(() => settled.set(true))
    const current = keyed()
    selection()
    if (!current) {
      return
    }
    const unsubscribe = untracked(() =>
      subscribe(current, (liveOnly: boolean) => {
        // A template may read state that only live attributes show, like `pending`.
        stateChanges.update((count) => count + 1)
        if (liveOnly && !conditional(current)) {
          return
        }
        if (!template) {
          sync(false)
        } else if (isPresent(current) !== !!view) {
          renders.soon()
        }
        changes.update((count) => count + 1)
      })
    )
    onCleanup(unsubscribe)
  })

  if (joined) {
    effect((onCleanup) => {
      const other = joined.part()
      if (!other) {
        return
      }
      onCleanup(
        untracked(() =>
          subscribe(other, () => {
            sync()
            changes.update((count) => count + 1)
          })
        )
      )
    })
  }

  effect(() => {
    changes()
    const current = part()
    joined?.part()
    portal?.()
    plain?.()
    element()
    untracked(() => {
      render()
      const el = element()
      const id = el?.getAttribute("id")
      if (current && !shown && id) {
        takeOwnId(current, id)
      }
      sync()
    })
  })

  afterRenderEffect(() => {
    element()
    inPage = true
    fresh = false
    untracked(sync)
  })

  inject(DestroyRef).onDestroy(() => {
    // Unbinding can change state, and a part that hears it must not bind again.
    destroyed = true
    unbind()
    head(undefined)
    // Angular has taken the element out, and going home would put it back.
    goHome(false)
    if (claimed?.lone) {
      release(claimed.instance, slot, own)
    }
    const ranks = slotRanks.get(host) ?? []
    ranks.splice(ranks.indexOf(rank), 1)
    if (roving) {
      const rovers = rovingRanks.get(host) ?? []
      rovers.splice(rovers.indexOf(rank), 1)
    }
    // An element Angular took out keeps what the part wrote, as in other
    // frameworks: Chrome never collects a detached <img> whose src is removed.
    const el = untracked(element)
    if (el?.isConnected) {
      releaseAttrs(el, channel)
      untracked(giving)?.apply(el, {}, `${channel}:given`)
    }
  })

  const state = computed(
    () => {
      if (!settled() && !ready()) {
        return unsettled
      }
      stateChanges()
      const current = asMine(part())
      return current && (partState(current) as StateOf<P, S>)
    },
    {
      equal: (a, b) =>
        a === b || (!!a && !!b && sameState(a as object, b as object)),
    }
  )
  const present = computed(() => {
    stateChanges()
    const current = asMine(part())
    return !!current && isPresent(current)
  })
  const attrs = computed(
    () => {
      changes()
      const current = asMine(part())
      return current ? partAttrs(current) : {}
    },
    { equal: () => false }
  )
  return { attrs, element: element.asReadonly(), present, state }
}

/**
 * Binds the directive's element to one part of a component. Call it in a
 * field initializer. On an element, the part stays in the page and is hidden
 * while it isn't present. On an `<ng-template>`, which the `*` form makes,
 * the element exists only while the part is present.
 * @experimental
 */
function usePart<P extends Primitive, S extends SlotName<P>>(
  owner: PrimitiveHandle<P>,
  slot: S,
  props: () => PropsOf<P, S> = () => ({}) as PropsOf<P, S>,
  options: PartOptions = {}
) {
  return useRankedPart(owner, slot, props, options)
}

// `usePart` for a part that gives its `data-slot` to the other parts on its
// element that rank lower. A `roving` part's tab index moves with arrow keys.
function useRankedPart<P extends Primitive, S extends SlotName<P>>(
  owner: PrimitiveHandle<P>,
  slot: S,
  props: () => PropsOf<P, S> = () => ({}) as PropsOf<P, S>,
  options: PartOptions = {},
  rank = 0,
  roving = false
) {
  const { element, present, state } = bindPart(
    () => owner,
    slot,
    props,
    options,
    undefined,
    {} as StateOf<P, S>,
    rank,
    roving
  )
  return { element, present, state: state as Signal<StateOf<P, S>> }
}

// `usePart` for a part that may sit outside its component, like a trigger in
// a table row for a dialog elsewhere: `owner` reads the component it belongs
// to now. Until there's one, the element is plain and `state()` is undefined.
function useOutsidePart<P extends Primitive, S extends SlotName<P>>(
  owner: () => PrimitiveHandle<P> | undefined,
  slot: S,
  props: () => PropsOf<P, S> = () => ({}) as PropsOf<P, S>,
  options: PartOptions = {},
  plain?: Plain,
  rank = 0
) {
  return bindPart(
    owner,
    slot,
    props,
    options,
    plain,
    undefined,
    rank,
    false,
    true
  )
}

export {
  type Joined,
  type PartOptions,
  type PopupContainer,
  type PrimitiveHandle,
  startGiving,
  Renders,
  useFeature,
  useId,
  useOutsidePart,
  usePart,
  usePrimitive,
  useRankedPart,
  useStore,
}
