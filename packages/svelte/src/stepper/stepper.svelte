<!--
@component
Steps a person goes through in order, like a checkout or a setup wizard,
with the current step's content and buttons to move between them.
@experimental
-->
<script lang="ts" generics="T extends string = string">
  import type { ChangeDetails } from "@ui-sdk/core"
  import {
    stepper as stepperPrimitive,
    type StepperController,
    type StepperOrientation,
    type StepperState,
    type StepperValueChangeReason,
  } from "@ui-sdk/core/stepper"
  import { sameShape } from "../bindable.svelte"
  import Part from "../part.svelte"
  import { provideInstance } from "../instance"
  import {
    useHandlePart,
    usePrimitive,
    type PartProps,
  } from "../use-primitive.svelte"

  type Details = ChangeDetails<StepperValueChangeReason>

  let {
    value = $bindable(),
    defaultValue,
    orientation,
    linear,
    loop,
    controller,
    debug,
    onValueChange,
    ...rest
  }: PartProps<"div", StepperState> & {
    /** The current step's value. Bind it with `bind:value` to control the stepper. `null` makes the first step current. */
    value?: T | null
    /** The step current at first, when uncontrolled. Defaults to the first step. */
    defaultValue?: T | null
    /** Which arrow keys move between steps: left and right, or up and down. */
    orientation?: StepperOrientation
    /** Whether steps are taken in order. A person can go back to any step, and forward only to the next one, or past steps marked `completed`. */
    linear?: boolean
    /** Whether arrow keys wrap from the last step to the first. */
    loop?: boolean
    /** Moves the stepper from anywhere. Create one with `createStepperController()`. */
    controller?: StepperController<T>
    /** Logs every state change with its reason. */
    debug?: boolean
    /** Runs when the current step wants to change. `details.reason` says why, and `details.cancel()` stops it. */
    onValueChange?: (value: T | null, details: Details) => void
  } = $props()

  const id = $props.id()
  const stepper = usePrimitive(stepperPrimitive, () => ({
    id,
    get value() {
      return value
    },
    defaultValue,
    orientation,
    linear,
    loop,
    controller: controller as StepperController | undefined,
    debug,
    onValueChange: (next: string | null, details: Details) => {
      // The callback runs first, so a cancel there keeps `value`, and a value the parent sets there wins.
      const before = value
      onValueChange?.(next as T | null, details)
      if (!details.canceled && sameShape(value, before)) {
        value = next as T | null
      }
    },
  }))
  provideInstance(stepperPrimitive, stepper)
  const root = useHandlePart(stepper, "root")
</script>

<Part tag="div" part={root} props={rest} />
