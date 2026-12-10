"use client"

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
} from "@ui-sdk/react/stepper"
import { CheckIcon } from "lucide-react"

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
        {steps.map((step, index) => (
          <StepperItem key={step.value} value={step.value}>
            <StepperTrigger>
              <StepperIndicator>
                <span>{index + 1}</span>
                <CheckIcon aria-hidden="true" />
              </StepperIndicator>
            </StepperTrigger>
            <StepperTitle>{step.title}</StepperTitle>
            <StepperDescription>{step.description}</StepperDescription>
            {index < steps.length - 1 && <StepperSeparator />}
          </StepperItem>
        ))}
      </StepperList>
      {steps.map((step) => (
        <StepperPanel key={step.value} value={step.value} keepMounted>
          {step.content}
        </StepperPanel>
      ))}
      <div data-slot="row">
        <StepperPrevious>Back</StepperPrevious>
        <StepperNext data-variant="solid">Next</StepperNext>
      </div>
    </Stepper>
  )
}

export { Example }
