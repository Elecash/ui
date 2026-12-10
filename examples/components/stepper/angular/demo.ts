import { Component } from "@angular/core"
import { LucideCheck } from "@lucide/angular"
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
} from "@ui-sdk/angular/stepper"

@Component({
  imports: [
    LucideCheck,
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
  ],
  template: `
    <div uiStepper aria-label="Checkout">
      <ol uiStepperList>
        @for (step of steps; track step.value; let index = $index) {
          <li uiStepperItem [value]="step.value">
            <button uiStepperTrigger>
              <span uiStepperIndicator>
                <span>{{ index + 1 }}</span>
                <svg lucideCheck aria-hidden="true"></svg>
              </span>
            </button>
            <div uiStepperTitle>{{ step.title }}</div>
            <div uiStepperDescription>{{ step.description }}</div>
            @if (index < steps.length - 1) {
              <div uiStepperSeparator></div>
            }
          </li>
        }
      </ol>
      @for (step of steps; track step.value) {
        <div uiStepperPanel [value]="step.value" keepMounted>
          {{ step.content }}
        </div>
      }
      <div data-slot="row">
        <button uiStepperPrevious>Back</button>
        <button uiStepperNext data-variant="solid">Next</button>
      </div>
    </div>
  `,
})
class Example {
  readonly steps = [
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
}

export { Example }
