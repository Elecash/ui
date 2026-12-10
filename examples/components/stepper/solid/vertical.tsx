import {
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
  createStepperController,
} from "@ui-sdk/solid/stepper"
import { createSignal, For, Show } from "solid-js"
import { useLog } from "../../../shared/solid/log"

const steps = [
  { value: "account", title: "Account", description: "Your name and email" },
  {
    value: "workspace",
    title: "Workspace",
    description: "Name it and pick a region",
    completed: true,
  },
  { value: "invite", title: "Invite", description: "Bring your team" },
  {
    value: "billing",
    title: "Billing",
    description: "Not on the free plan",
    disabled: true,
  },
]

function Example() {
  const log = useLog()
  const stepper = createStepperController()
  const [value, setValue] = createSignal<string | null>("account")

  return (
    <div data-slot="stack">
      <div data-slot="controls">
        <button type="button" onClick={() => stepper.setValue("invite")}>
          Skip to Invite
        </button>
      </div>
      <Stepper
        aria-label="Setup"
        orientation="vertical"
        loop={false}
        value={value()}
        onValueChange={(next, details) => {
          setValue(next)
          log(`value: ${next} (${details.reason})`)
        }}
        controller={stepper}
      >
        <StepperList>
          <For each={steps}>
            {(step, index) => (
              <StepperItem
                value={step.value}
                completed={step.completed}
                disabled={step.disabled}
              >
                <StepperTrigger>
                  <StepperIndicator>{index() + 1}</StepperIndicator>
                </StepperTrigger>
                <StepperTitle>{step.title}</StepperTitle>
                <StepperDescription>{step.description}</StepperDescription>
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
              {step.title} settings.
            </StepperPanel>
          )}
        </For>
        <div data-slot="row">
          <StepperPrevious>Back</StepperPrevious>
          <StepperNext data-variant="solid">Next</StepperNext>
        </div>
      </Stepper>
    </div>
  )
}

export { Example }
