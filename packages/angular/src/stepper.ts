import { Directive, inject, input, output } from "@angular/core"
import {
  stepper,
  type StepperController,
  type StepperOrientation,
  type StepperValueChangeReason,
} from "@ui-sdk/core/stepper"
import { optionalBoolean } from "./inputs.ts"
import { emitTypedChange, type Change } from "./outputs.ts"
import { usePart, usePrimitive } from "./use-primitive.ts"

/**
 * What `(beforeValueChange)` emits: the step the stepper is about to make
 * current, why, and `cancel()` to keep the current one.
 * @experimental
 */
type StepperValueChange<Value extends string = string> = Change<
  Value | null,
  StepperValueChangeReason
>

/**
 * Steps a person goes through in order, like a checkout or a setup wizard, with the current step's content and buttons to move between them.
 * @experimental
 */
@Directive({ selector: "[uiStepper]", exportAs: "uiStepper" })
class Stepper<Value extends string = string> {
  /** Logs every state change with its reason to the console, in development builds. */
  readonly debug = input(undefined, { transform: optionalBoolean })
  /** The current step's value. Bind it with `[(value)]` to control the stepper. `null` makes the first step current. */
  readonly value = input<Value | null>()
  /** The step current at first, when uncontrolled. Defaults to the first step. */
  readonly defaultValue = input<Value | null>()
  /** Which arrow keys move between steps: left and right, or up and down. */
  readonly orientation = input<StepperOrientation>()
  /** Whether steps are taken in order. A person can go back to any step, and forward only to the next one, or past steps marked `completed`. */
  readonly linear = input(undefined, { transform: optionalBoolean })
  /** Whether arrow keys wrap from the last step to the first. */
  readonly loop = input(undefined, { transform: optionalBoolean })
  /** Moves the stepper from anywhere, made with `createStepperController()`. */
  readonly controller = input<StepperController<Value>>()
  /** The new value, after a change that wasn't canceled. */
  readonly valueChange = output<Value | null>()
  /** Runs before the value changes, with the reason and `cancel()`. */
  readonly beforeValueChange = output<StepperValueChange<Value>>()

  readonly handle = usePrimitive(stepper, () => ({
    debug: this.debug(),
    value: this.value(),
    defaultValue: this.defaultValue(),
    orientation: this.orientation(),
    linear: this.linear(),
    loop: this.loop(),
    controller: this.controller() as StepperController | undefined,
    onValueChange: emitTypedChange(this.beforeValueChange, this.valueChange),
  }))
  /** The stepper's state, as a signal. */
  readonly state = usePart(this.handle, "root").state
}

/**
 * The steps, as an ordered list.
 * @experimental
 */
@Directive({ selector: "[uiStepperList]", exportAs: "uiStepperList" })
class StepperList {
  /** The list's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "list").state
}

/**
 * One step. Its `value` names it, and `completed` marks a later step as done.
 * @experimental
 */
@Directive({ selector: "[uiStepperItem]", exportAs: "uiStepperItem" })
class StepperItem {
  /** Names the step. The current step's value is the stepper's `value`. */
  readonly value = input.required<string>()
  /** Whether the step can't be chosen. Next and previous skip it. */
  readonly disabled = input(undefined, { transform: optionalBoolean })
  /** Marks a step after the current one as done, which a linear stepper lets people jump past. */
  readonly completed = input(undefined, { transform: optionalBoolean })

  /** The part's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "item", () => ({
    value: this.value(),
    disabled: this.disabled(),
    completed: this.completed(),
  })).state
}

/**
 * The button that makes its step current. Arrow keys move between steps, and the current one says so with `aria-current="step"`.
 * @experimental
 */
@Directive({ selector: "[uiStepperTrigger]", exportAs: "uiStepperTrigger" })
class StepperTrigger {
  readonly #item = inject(StepperItem)

  /** The part's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "trigger", () => ({
    value: this.#item.value(),
  })).state
}

/**
 * The number or icon that marks its step.
 * @experimental
 */
@Directive({ selector: "[uiStepperIndicator]", exportAs: "uiStepperIndicator" })
class StepperIndicator {
  readonly #item = inject(StepperItem)

  /** The part's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "indicator", () => ({
    value: this.#item.value(),
  })).state
}

/**
 * The line between its step and the next one. Hidden from assistive technology.
 * @experimental
 */
@Directive({ selector: "[uiStepperSeparator]", exportAs: "uiStepperSeparator" })
class StepperSeparator {
  readonly #item = inject(StepperItem)

  /** The part's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "separator", () => ({
    value: this.#item.value(),
  })).state
}

/**
 * What the step is. It names its trigger.
 * @experimental
 */
@Directive({ selector: "[uiStepperTitle]", exportAs: "uiStepperTitle" })
class StepperTitle {
  readonly #item = inject(StepperItem)

  /** The part's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "title", () => ({
    value: this.#item.value(),
  })).state
}

/**
 * More about its step. It describes its trigger.
 * @experimental
 */
@Directive({
  selector: "[uiStepperDescription]",
  exportAs: "uiStepperDescription",
})
class StepperDescription {
  readonly #item = inject(StepperItem)

  /** The part's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "description", () => ({
    value: this.#item.value(),
  })).state
}

/**
 * The content of the step its `value` names, in the page while that step is
 * current. `*uiStepperPanel="'address'"` renders it only while it's shown.
 * @experimental
 */
@Directive({ selector: "[uiStepperPanel]", exportAs: "uiStepperPanel" })
class StepperPanel {
  /** The step whose content this is. */
  readonly value = input<string>()
  /** The same value, from the `*uiStepperPanel="'address'"` form. */
  readonly uiStepperPanel = input<string | "">()
  /** Whether the panel stays in the page, hidden, while its step isn't current. */
  readonly keepMounted = input(undefined, { transform: optionalBoolean })

  /** The panel's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "panel", () => ({
    value: this.value() ?? (this.uiStepperPanel() as string),
    keepMounted: this.keepMounted(),
  })).state

  static ngTemplateContextGuard(
    _directive: StepperPanel,
    context: unknown
  ): context is { $implicit: ReturnType<StepperPanel["state"]> } {
    return true
  }
}

/**
 * Moves to the previous enabled step. Disabled at the first one.
 * @experimental
 */
@Directive({ selector: "[uiStepperPrevious]", exportAs: "uiStepperPrevious" })
class StepperPrevious {
  /** The button's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "previous").state
}

/**
 * Moves to the next enabled step. Disabled at the last one.
 * @experimental
 */
@Directive({ selector: "[uiStepperNext]", exportAs: "uiStepperNext" })
class StepperNext {
  /** The button's state, as a signal. */
  readonly state = usePart(inject(Stepper).handle, "next").state
}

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
  type StepperValueChange,
}
