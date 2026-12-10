// `providePartAttributes`, in its own module, so only a page that calls it
// ships its code.
import type { PartAttributes, Primitive } from "@ui-sdk/core"
import { provide, type InjectionKey } from "vue"
import { startGiving } from "./use-primitive"

const partAttributes = new WeakMap<Primitive, InjectionKey<PartAttributes>>()
function keyOf(primitive: Primitive) {
  let key = partAttributes.get(primitive)
  if (!key) {
    partAttributes.set(
      primitive,
      (key = Symbol(`${primitive.name}-attributes`))
    )
  }
  return key
}

/**
 * Gives every part of the primitive's roots below the calling component its
 * attributes, like the classes of a theme, without a component around each
 * part. The nearest call wins, and other primitives' parts are left alone.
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
  startGiving(keyOf)
  provide(keyOf(primitive), attributes as PartAttributes)
}

export { providePartAttributes }
