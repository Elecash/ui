// `providePartAttributes`, in its own module with Svelte's context code, so
// only a page that calls it has its parts look for the function around them.
import type { PartAttributes, Primitive } from "@ui-sdk/core"
import { getContext, setContext } from "svelte"
import { findPartAttributes } from "./use-primitive.svelte"

const keys = new WeakMap<Primitive, symbol>()
function keyOf(primitive: Primitive) {
  let key = keys.get(primitive)
  if (!key) {
    keys.set(primitive, (key = Symbol(`${primitive.name}-attributes`)))
  }
  return key
}

findPartAttributes((primitive) =>
  getContext<PartAttributes | undefined>(keyOf(primitive))
)

/**
 * Gives every part of a primitive below the calling component its attributes,
 * like the classes of a theme, without a component around each part. The
 * nearest call wins, and other primitives' parts are left alone.
 * @example
 * providePartAttributes(tabs, (slot, attributes) => ({
 *   ...attributes,
 *   class: [theme[slot], attributes.class],
 * }))
 * @experimental
 */
function providePartAttributes<P extends Primitive>(
  primitive: P,
  attributes: PartAttributes<P>
) {
  setContext(keyOf(primitive), attributes)
}

export { providePartAttributes }
