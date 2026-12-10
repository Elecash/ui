// `PartAttributesProvider`, in its own module with the code that applies what
// it gives, so only a page that renders one ships that code.
import type { PartAttributes, Primitive } from "@ui-sdk/core"
import type { JSX } from "@solidjs/web"
import {
  createContext,
  createMemo,
  merge,
  omit,
  untrack,
  type Context,
} from "solid-js"
import { provided, startGiving } from "./use-primitive"

const partAttributes = new WeakMap<Primitive, Context<PartAttributes | null>>()
function contextOf(primitive: Primitive) {
  let context = partAttributes.get(primitive)
  if (!context) {
    partAttributes.set(
      primitive,
      (context = createContext<PartAttributes | null>(null))
    )
  }
  return context
}

/**
 * Gives every part of a primitive inside it its props, like the classes of a
 * theme, without a component around each part. The nearest one wins, and
 * other primitives' parts are left alone. A part's children aren't among the
 * props the function gets: they stay as they are.
 * @example
 * <PartAttributesProvider
 *   primitive={tabs}
 *   attributes={(slot, props) => ({
 *     ...props,
 *     class: [theme[slot], props.class],
 *   })}
 * >
 *   <Tabs />
 * </PartAttributesProvider>
 * @experimental
 */
function PartAttributesProvider<P extends Primitive>(props: {
  primitive: P
  attributes: PartAttributes<P>
  children?: JSX.Element
}) {
  const Given = contextOf(untrack(() => props.primitive))
  const attributes = ((slot, given) =>
    props.attributes(slot as never, given)) as PartAttributes
  return provided(<Given value={attributes}>{props.children}</Given>)
}

// Its children stay out: reading them here would create them outside the
// part, and again on every change. A class or a style given as a function of
// state reaches the function resolved, for every state.
function givenProps(
  given: PartAttributes,
  slot: string,
  props: Record<string, any>
) {
  const rest = omit(props, "children")
  const result = createMemo(() => {
    const byState = {
      class: typeof rest.class === "function",
      style: typeof rest.style === "function",
    }
    if (!byState.class && !byState.style) {
      return given(slot, rest)
    }
    const at = (state: unknown) =>
      given(
        slot,
        merge(rest, {
          class: byState.class ? rest.class(state) : rest.class,
          style: byState.style ? rest.style(state) : rest.style,
        })
      )
    return {
      ...given(
        slot,
        merge(rest, {
          ...(byState.class && { class: undefined }),
          ...(byState.style && { style: undefined }),
        })
      ),
      ...(byState.class && { class: (state: unknown) => at(state).class }),
      ...(byState.style && { style: (state: unknown) => at(state).style }),
    }
  })
  // Its `ref` and `render` aren't the theme's to drop either.
  const own = {
    get ref() {
      return props.ref
    },
    get render() {
      return props.render
    },
  }
  return merge(own, result, {
    get children() {
      return props.children
    },
  })
}

startGiving({ context: contextOf, props: givenProps })

export { PartAttributesProvider }
