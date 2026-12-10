import { Component, signal } from "@angular/core"
import { useLog } from "../../../shared/angular/log"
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
} from "@ui-sdk/angular/stepper"

@Component({
  imports: [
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
    <div data-slot="stack">
      <div data-slot="controls">
        <button type="button" (click)="stepper.setValue('invite')">
          Skip to Invite
        </button>
      </div>
      <div
        uiStepper
        aria-label="Setup"
        orientation="vertical"
        [loop]="false"
        [(value)]="value"
        (beforeValueChange)="
          log('value: ' + $event.value + ' (' + $event.reason + ')')
        "
        [controller]="stepper"
      >
        <ol uiStepperList>
          @for (step of steps; track step.value; let index = $index) {
            <li
              uiStepperItem
              [value]="step.value"
              [completed]="step.completed ?? false"
              [disabled]="step.disabled ?? false"
            >
              <button uiStepperTrigger>
                <span uiStepperIndicator>{{ index + 1 }}</span>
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
          <div *uiStepperPanel="step.value">{{ step.title }} settings.</div>
        }
        <div data-slot="row">
          <button uiStepperPrevious>Back</button>
          <button uiStepperNext data-variant="solid">Next</button>
        </div>
      </div>
    </div>
  `,
})
class Example {
  readonly log = useLog()

  readonly stepper = createStepperController()

  readonly value = signal<string | null>("account")

  readonly steps: {
    value: string
    title: string
    description: string
    completed?: boolean
    disabled?: boolean
  }[] = [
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
}

export { Example }
