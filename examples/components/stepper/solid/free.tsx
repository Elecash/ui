import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperPanel,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@ui-sdk/solid/stepper"
import { For, Show } from "solid-js"

const steps = [
  { value: "basics", title: "Basics" },
  { value: "details", title: "Details" },
  { value: "media", title: "Media" },
  { value: "publish", title: "Publish" },
]

function Example() {
  return (
    <Stepper aria-label="New listing" linear={false} defaultValue="details">
      <StepperList>
        <For each={steps}>
          {(step, index) => (
            <StepperItem value={step.value}>
              <StepperTrigger>
                <StepperIndicator>{index() + 1}</StepperIndicator>
              </StepperTrigger>
              <StepperTitle>{step.title}</StepperTitle>
              <Show when={index() < steps.length - 1}>
                <StepperSeparator />
              </Show>
            </StepperItem>
          )}
        </For>
      </StepperList>
      <For each={steps}>
        {(step) => (
          <StepperPanel value={step.value}>
            {step.title} of the listing.
          </StepperPanel>
        )}
      </For>
    </Stepper>
  )
}

export { Example }
