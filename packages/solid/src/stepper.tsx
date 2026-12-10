import { stepper } from "@ui-sdk/core/stepper"
import { createParts } from "./use-primitive"

const parts = createParts(stepper, {
  root: "div",
  list: "ol",
  item: "li",
  trigger: "button",
  indicator: "span",
  separator: "div",
  title: "div",
  description: "div",
  panel: "div",
  previous: "button",
  next: "button",
})

/**
 * Steps a person goes through in order, like a checkout or a setup wizard,
 * with the current step's content and buttons to move between them.
 * @experimental
 */
const Stepper = parts.Root

/**
 * The steps, as an ordered list.
 * @experimental
 */
const StepperList = parts.List

/**
 * One step. Its `value` names it, and `completed` marks a later step as done.
 * @experimental
 */
const StepperItem = parts.Item

/**
 * The button that makes its step current. Arrow keys move between steps, and
 * the current one says so with `aria-current="step"`.
 * @experimental
 */
const StepperTrigger = parts.Trigger

/**
 * The number or icon that marks its step.
 * @experimental
 */
const StepperIndicator = parts.Indicator

/**
 * The line between its step and the next one. Hidden from assistive
 * technology.
 * @experimental
 */
const StepperSeparator = parts.Separator

/**
 * What the step is. It names its trigger.
 * @experimental
 */
const StepperTitle = parts.Title

/**
 * More about its step. It describes its trigger.
 * @experimental
 */
const StepperDescription = parts.Description

/**
 * The content of the step its `value` names, in the page while that step is
 * current.
 * @experimental
 */
const StepperPanel = parts.Panel

/**
 * Moves to the previous enabled step. Disabled at the first one.
 * @experimental
 */
const StepperPrevious = parts.Previous

/**
 * Moves to the next enabled step. Disabled at the last one.
 * @experimental
 */
const StepperNext = parts.Next

export { createStepperController } from "@ui-sdk/core/stepper"
export type {
  StepperApi,
  StepperChangeOptions,
  StepperController,
  StepperDescriptionState,
  StepperIndicatorState,
  StepperItemProps,
  StepperItemState,
  StepperListState,
  StepperNextState,
  StepperOptions,
  StepperOrientation,
  StepperPanelProps,
  StepperPanelState,
  StepperPreviousState,
  StepperPrimitive,
  StepperSeparatorState,
  StepperState,
  StepperStatus,
  StepperTitleState,
  StepperTriggerState,
  StepperValueChangeReason,
} from "@ui-sdk/core/stepper"

export {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPanel,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
}
