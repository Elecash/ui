// `providePartAttributes`, in its own module with the code that applies what
// it gives, so only a page that calls it ships that code.
import type { PartAttributes, Primitive } from "@ui-sdk/core"
import { applyGiven } from "@ui-sdk/core/renderer"
import { givers, startGiving } from "./define-element"

// The functions given, by the element around the roots, and a count of the
// calls, so each part looks again only after one.
const givenAround = new WeakMap<Element, Map<Primitive, PartAttributes>>()
let calls = 0

function givenFor(el: Element, primitive: Primitive) {
  for (
    let node: Element | null = el;
    node;
    node = node.parentElement ?? (node.getRootNode() as ShadowRoot).host ?? null
  ) {
    const given = givenAround.get(node)?.get(primitive)
    if (given) {
      return given
    }
  }
  return undefined
}

// Found from a part inside its root, and from the root for one moved into a
// container or connected from outside. Written again with the part's own, so
// a class a framework wrote over comes back.
const giving = {
  give(
    owner: Element,
    primitive: Primitive,
    part: {
      el: HTMLElement
      slot: string
      given?: number
      givenBy?: PartAttributes
    },
    channel: string
  ) {
    if (part.given !== calls) {
      part.given = calls
      part.givenBy = givenFor(
        owner.contains(part.el) ? part.el : owner,
        primitive
      )
    }
    applyGiven(part.el, part.givenBy?.(part.slot, {}) ?? {}, channel)
  },
  release(
    part: { el: HTMLElement; given?: number; givenBy?: PartAttributes },
    channel: string
  ) {
    if (part.given !== undefined) {
      applyGiven(part.el, {}, channel)
      part.given = part.givenBy = undefined
    }
  },
}

/**
 * Gives every part of a primitive whose root is inside `el`, or is `el`, its
 * attributes, like the classes of a theme. The element given some nearest a part
 * wins, and other primitives' parts are left alone. A part's own attributes
 * are on its element, so the function gets none, and what it returns joins
 * them. Returns a function that takes them back.
 * @example
 * providePartAttributes(document.body, tabs, (slot) => ({ class: theme[slot] }))
 * @experimental
 */
function providePartAttributes<P extends Primitive>(
  el: Element,
  primitive: P,
  attributes: PartAttributes<P>
) {
  startGiving(giving)
  let given = givenAround.get(el)
  if (!given) {
    givenAround.set(el, (given = new Map()))
  }
  given.set(primitive, attributes as PartAttributes)
  const giveAgain = () => {
    calls++
    givers.forEach((give) => give())
  }
  giveAgain()
  return () => {
    if (given.get(primitive) === attributes) {
      given.delete(primitive)
      giveAgain()
    }
  }
}

export { providePartAttributes }
