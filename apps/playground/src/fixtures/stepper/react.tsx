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
} from "@ui-sdk/react/stepper"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { stepperFixture as f, stepperOptions } from "tests/fixtures/stepper.ts"

const controller = createStepperController()

function Fixture() {
  const { options, completed, disabled } = stepperOptions()
  const [changes, setChanges] = React.useState<string[]>([])
  return (
    <div className="fixture">
      <button>Before</button>
      <Stepper
        className="stepper"
        aria-label={f.label}
        controller={controller}
        onValueChange={(value, details) =>
          setChanges((all) => [...all, `${value}:${details.reason}`])
        }
        {...options}
      >
        <StepperList>
          {f.steps.map((step, index) => (
            <StepperItem
              key={step.value}
              value={step.value}
              completed={completed.includes(step.value)}
              disabled={disabled.includes(step.value)}
            >
              <StepperTrigger>
                <StepperIndicator>{index + 1}</StepperIndicator>
              </StepperTrigger>
              <StepperTitle>{step.title}</StepperTitle>
              <StepperDescription>{step.description}</StepperDescription>
              {index < f.steps.length - 1 && <StepperSeparator />}
            </StepperItem>
          ))}
        </StepperList>
        {f.steps.map((step) => (
          <StepperPanel key={step.value} value={step.value}>
            {step.title} form
          </StepperPanel>
        ))}
        <StepperPrevious>Back</StepperPrevious>
        <StepperNext>Next</StepperNext>
      </Stepper>
      <button>After</button>
      <button onClick={() => controller.setValue("review")}>
        Go to Review
      </button>
      <output data-testid="changes">{changes.join(" ")}</output>
    </div>
  )
}

function mount(root: HTMLElement) {
  createRoot(root).render(
    <React.StrictMode>
      <Fixture />
    </React.StrictMode>
  )
}

export { Fixture, mount }
