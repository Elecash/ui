import type { PrimitiveGeneric } from "../../foundation/kernel/primitive-types"
import type { StepperOptions, StepperState } from "./stepper"

// Stepper's types as functions of its value type `T`, so every renderer's
// `Stepper` infers `T` from `value`, `defaultValue` or `onValueChange`.
interface StepperGeneric extends PrimitiveGeneric {
  T: string
  options: StepperOptions<this["T"] & string>
  state: StepperStates<this["T"] & string>
}
type StepperStates<T extends string> = { root: StepperState<T> }

export type { StepperGeneric }
