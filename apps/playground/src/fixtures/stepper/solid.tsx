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
import { render } from "@solidjs/web"
import { createSignal, For, Show } from "solid-js"
import { stepperFixture as f, stepperOptions } from "tests/fixtures/stepper.ts"

const controller = createStepperController()

function Fixture() {
  const { options, completed, disabled } = stepperOptions()
  const [changes, setChanges] = createSignal<string[]>([])
  return (
    <div class="fixture">
      <button>Before</button>
      <Stepper
        class="stepper"
        aria-label={f.label}
        controller={controller}
        onValueChange={(value, details) =>
          setChanges((all) => [...all, `${value}:${details.reason}`])
        }
        {...options}
      >
        <StepperList>
          <For each={f.steps} keyed={(step) => step.value}>
            {(step, index) => (
              <StepperItem
                value={step().value}
                completed={completed.includes(step().value)}
                disabled={disabled.includes(step().value)}
              >
                <StepperTrigger>
                  <StepperIndicator>{index() + 1}</StepperIndicator>
                </StepperTrigger>
                <StepperTitle>{step().title}</StepperTitle>
                <StepperDescription>{step().description}</StepperDescription>
                <Show when={index() < f.steps.length - 1}>
                  <StepperSeparator />
                </Show>
              </StepperItem>
            )}
          </For>
        </StepperList>
        <For each={f.steps} keyed={(step) => step.value}>
          {(step) => (
            <StepperPanel value={step().value}>
              {step().title} form
            </StepperPanel>
          )}
        </For>
        <StepperPrevious>Back</StepperPrevious>
        <StepperNext>Next</StepperNext>
      </Stepper>
      <button>After</button>
      <button onClick={() => controller.setValue("review")}>
        Go to Review
      </button>
      <output data-testid="changes">{changes().join(" ")}</output>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { Fixture, mount }
