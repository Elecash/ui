import type { Primitive, PropsOf, SlotName } from "@ui-sdk/core"
import { portalTarget, renderedAt } from "@ui-sdk/core/renderer"
import { isServer, Portal, type JSX } from "@solidjs/web"
import {
  children,
  createContext,
  createMemo,
  isHydrating,
  Show,
  useContext,
  type Context,
} from "solid-js"
import { mayHaveProp, usePart, type PrimitiveHandle } from "./use-primitive"

// Where a popup renders: an element or fragment, or nothing to render in place.
type PopupContainer = Element | DocumentFragment | null | undefined

const noContainer: () => PopupContainer = () => undefined

// The container the nearest popup above renders into. Popups inside it render
// there too, like a menu inside a portaled popover, unless they name their own.
const InheritedContainer = createContext<() => PopupContainer>(noContainer)

// A getter for a popup's container: its own, else the one the popup around it renders into.
function usePopupContainer(own: () => PopupContainer) {
  const inherited = useContext(InheritedContainer)
  if (own === noContainer) {
    return inherited
  }
  return () => own() ?? inherited()
}

function resolvePopupContainer(
  props: { container?: PopupContainer },
  fromRoot: () => PopupContainer
) {
  return usePopupContainer(
    mayHaveProp(props, "container", true)
      ? () => props.container ?? fromRoot()
      : fromRoot
  )
}

// A root's container. Under a root of its kind that names one, a root without
// one still gives its own, so its content does not pick that one up.
function rootContainer(
  props: { container?: PopupContainer },
  context?: Context<() => PopupContainer>
) {
  const outer = context ? useContext(context) : noContainer
  return mayHaveProp(props, "container", true) || outer !== noContainer
    ? () => props.container
    : outer
}

// Renders a popup in place, in the top layer, or into its container. Without
// top layer support, it goes to the body. Popups inside inherit the container.
function renderPopup(
  element: () => JSX.Element,
  container: () => PopupContainer,
  inline?: () => boolean | undefined
) {
  if (
    !isServer &&
    !isHydrating() &&
    container === noContainer &&
    !inline &&
    portalTarget(undefined) == null
  ) {
    return element()
  }
  const target = createMemo(() =>
    inline?.() ? null : portalTarget(container())
  )
  const content = () => (
    <InheritedContainer value={container}>{element()}</InheritedContainer>
  )
  return (
    <Show when={target()} fallback={content()}>
      {(mount) => {
        // The nodes it moves sit where the portal is in the page: a node it
        // leaves there, or while hydrating, a getter for one.
        let place: Node | (() => Node) | undefined
        const at = () => (typeof place === "function" ? place() : place)
        const nodes = children(content)
        const placed = () => {
          for (const node of nodes.toArray()) {
            if (node instanceof Node) {
              renderedAt(node, at)
            }
          }
          return nodes()
        }
        // Uncalled, so the portal swaps changed nodes in place rather than
        // removing its content and appending it again after other popups.
        const inside = placed as unknown as JSX.Element
        place = (<Portal mount={mount() as Element}>{inside}</Portal>) as
          Node | (() => Node)
        return place as JSX.Element
      }}
    </Show>
  )
}

/**
 * A popup's part, like its content or backdrop, rendered into its container
 * while its slot is present, inside `viewport` when given. Presence is checked
 * before the popup renders, so a closed popup mounts no portal.
 */
function popupPart<P extends Primitive, S extends SlotName<P>>(
  popup: PrimitiveHandle<P>,
  slot: S,
  part: () => PropsOf<P, S>,
  props: Record<string, any>,
  container: () => PopupContainer,
  viewport?: typeof sheetViewport,
  inline?: () => boolean | undefined
) {
  const element = () => usePart(popup, slot, part, props, "div")
  return (
    <Show when={popup.present(slot, part)}>
      {renderPopup(
        viewport ? () => viewport(popup, element) : element,
        container,
        inline
      )}
    </Show>
  )
}

/**
 * Wraps a popup's content in the full-screen viewport a sheet sits in, while
 * its `viewport` slot is present: always for a drawer, and for a popup while
 * it presents as a sheet. The viewport is what goes into the top layer. Its
 * attributes are a subset of the content's, so the content's render keeps it current.
 */
function sheetViewport(
  popup: PrimitiveHandle<Primitive>,
  element: () => JSX.Element
) {
  return (
    <Show when={popup.present("viewport")} fallback={element()}>
      <div {...popup.slot("viewport")}>{element()}</div>
    </Show>
  )
}

export {
  useControllerEntry,
  useControllerTarget,
  withTarget,
} from "./controller-target"

export {
  noContainer,
  type PopupContainer,
  popupPart,
  rootContainer,
  renderPopup,
  resolvePopupContainer,
  sheetViewport,
  usePopupContainer,
}
