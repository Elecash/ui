// `PartAttributesProvider`, in its own module with the code that applies what
// it gives, so only a page that renders one ships that code.
import type { PartAttributes, Primitive } from "@ui-sdk/core"
import * as React from "react"
import { keepOwn, startGiving } from "./use-primitive"

const partAttributes = new WeakMap<
  Primitive,
  React.Context<PartAttributes | null>
>()
function contextOf(primitive: Primitive) {
  let context = partAttributes.get(primitive)
  if (!context) {
    partAttributes.set(
      primitive,
      (context = React.createContext<PartAttributes | null>(null))
    )
  }
  return context
}

/**
 * Gives every part of a primitive inside it its props, like the class names
 * of a theme, without a component around each part. The nearest one wins, and
 * other primitives' parts are left alone.
 * @example
 * <PartAttributesProvider
 *   primitive={tabs}
 *   attributes={(slot, props) => ({
 *     ...props,
 *     className: [theme[slot], props.className].filter(Boolean).join(" "),
 *   })}
 * >
 *   <Tabs />
 * </PartAttributesProvider>
 * @experimental
 */
function PartAttributesProvider<P extends Primitive>({
  primitive,
  attributes,
  children,
}: {
  primitive: P
  attributes: PartAttributes<P>
  children?: React.ReactNode
}) {
  const Context = contextOf(primitive)
  return (
    <Context.Provider value={attributes as PartAttributes}>
      {children}
    </Context.Provider>
  )
}

// A part's props as the function around it returns them. It gets a class
// name and a style resolved, so one given as a function of state reaches it
// as the string or the object, for every state.
function givenProps(
  given: PartAttributes,
  slot: string,
  props: Record<string, any>
) {
  const call = (next: Record<string, any>) => keepOwn(next, given(slot, next))
  const { className, style } = props
  const byState = {
    className: typeof className === "function",
    style: typeof style === "function",
  }
  if (!byState.className && !byState.style) {
    return call(props)
  }
  const at = (state: unknown) =>
    call({
      ...props,
      className: byState.className ? className(state) : className,
      style: byState.style ? style(state) : style,
    })
  const result = call({
    ...props,
    ...(byState.className && { className: undefined }),
    ...(byState.style && { style: undefined }),
  })
  return {
    ...result,
    ...(byState.className && {
      className: (state: unknown) => at(state).className,
    }),
    ...(byState.style && { style: (state: unknown) => at(state).style }),
  }
}

startGiving({ context: contextOf, props: givenProps })

export { PartAttributesProvider }
