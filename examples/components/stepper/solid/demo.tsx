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
} from "@ui-sdk/solid/stepper"
import { For, Show } from "solid-js"

const steps = [
  {
    value: "address",
    title: "Address",
    description: "Where it ships",
    content: "Enter the shipping address.",
  },
  {
    value: "shipping",
    title: "Shipping",
    description: "How fast it comes",
    content: "Choose standard or express delivery.",
  },
  {
    value: "payment",
    title: "Payment",
    description: "How you pay",
    content: "Add a card or pay on delivery.",
  },
  {
    value: "review",
    title: "Review",
    description: "Check and place it",
    content: "Check the order, then place it.",
  },
]

function Example() {
  return (
    <Stepper aria-label="Checkout">
      <StepperList>
        <For each={steps}>
          {(step, index) => (
            <StepperItem value={step.value}>
              <StepperTrigger>
                <StepperIndicator>
                  <span>{index() + 1}</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </StepperIndicator>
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
          <StepperPanel value={step.value} keepMounted>
            {step.content}
          </StepperPanel>
        )}
      </For>
      <div data-slot="row">
        <StepperPrevious>Back</StepperPrevious>
        <StepperNext data-variant="solid">Next</StepperNext>
      </div>
    </Stepper>
  )
}

export { Example }
