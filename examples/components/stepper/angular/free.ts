import { Component } from "@angular/core"
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperPanel,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@ui-sdk/angular/stepper"

@Component({
  imports: [
    Stepper,
    StepperIndicator,
    StepperItem,
    StepperList,
    StepperPanel,
    StepperSeparator,
    StepperTitle,
    StepperTrigger,
  ],
  template: `
    <div
      uiStepper
      aria-label="New listing"
      [linear]="false"
      defaultValue="details"
    >
      <ol uiStepperList>
        @for (step of steps; track step.value; let index = $index) {
          <li uiStepperItem [value]="step.value">
            <button uiStepperTrigger>
              <span uiStepperIndicator>{{ index + 1 }}</span>
            </button>
            <div uiStepperTitle>{{ step.title }}</div>
            @if (index < steps.length - 1) {
              <div uiStepperSeparator></div>
            }
          </li>
        }
      </ol>
      @for (step of steps; track step.value) {
        <div *uiStepperPanel="step.value">{{ step.title }} of the listing.</div>
      }
    </div>
  `,
})
class Example {
  readonly steps = [
    { value: "basics", title: "Basics" },
    { value: "details", title: "Details" },
    { value: "media", title: "Media" },
    { value: "publish", title: "Publish" },
  ]
}

export { Example }
