import type { PrimitiveGeneric } from "../../foundation/kernel/primitive-types"
import type { TabsOptions, TabsState } from "./tabs"

// Tabs' types as functions of its value type `T`, so every renderer's `Tabs`
// infers `T` from `value`, `defaultValue` or `onValueChange`.
interface TabsGeneric extends PrimitiveGeneric {
  T: string | number
  defaults: { T: string }
  options: TabsOptions<this["T"] & (string | number)>
  state: TabsStates<this["T"] & (string | number)>
}
type TabsStates<T extends string | number> = { root: TabsState<T> }

export type { TabsGeneric }
