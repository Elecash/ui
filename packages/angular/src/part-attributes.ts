// `providePartAttributes`, in its own module with the code that applies what
// it gives, so only a page that calls it ships that code.
import { inject, InjectionToken } from "@angular/core"
import type { PartAttributes, Primitive } from "@ui-sdk/core"
import { applyGiven } from "@ui-sdk/core/renderer"
import { startGiving } from "./use-primitive.ts"

const tokens = new WeakMap<Primitive, InjectionToken<PartAttributes>>()
function tokenOf(primitive: Primitive) {
  let token = tokens.get(primitive)
  if (!token) {
    tokens.set(
      primitive,
      (token = new InjectionToken<PartAttributes>(
        `${primitive.name}-attributes`
      ))
    )
  }
  return token
}

const giving = {
  find: (primitive: Primitive) =>
    inject(tokenOf(primitive), { optional: true }),
  apply: applyGiven,
}

/**
 * Gives the parts of every root of a primitive below the component that
 * provides it their attributes, like the classes of a theme, a trigger outside
 * the root too. The one nearest a part wins, and other primitives' parts are
 * left alone. A part's own attributes are on its element, so the function gets
 * none, and what it returns joins them.
 * @example
 * providers: [
 *   providePartAttributes(tabs, (slot) => ({ class: theme[slot] })),
 * ]
 * @experimental
 */
function providePartAttributes<P extends Primitive>(
  primitive: P,
  attributes: PartAttributes<P>
) {
  startGiving(giving)
  return { provide: tokenOf(primitive), useValue: attributes }
}

export { providePartAttributes }
