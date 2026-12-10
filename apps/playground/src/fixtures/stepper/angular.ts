import { Component } from "@angular/core"
import {
  createStepperController,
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
  type StepperValueChange,
} from "@ui-sdk/angular/stepper"
import {
  stepperFixture,
  stepperOptions,
} from "../../../../../tests/fixtures/stepper"
import { mountAngular, state } from "../../angular-mount"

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
    <div class="fixture">
      <button>Before</button>
      <div
        uiStepper
        class="stepper"
        [attr.aria-label]="f.label"
        [controller]="controller"
        [orientation]="setup.options.orientation"
        [linear]="setup.options.linear"
        [loop]="setup.options.loop"
        [defaultValue]="setup.options.defaultValue"
        (beforeValueChange)="log($event)"
      >
        <ol uiStepperList>
          @for (step of f.steps; track step.value; let index = $index) {
            <li
              uiStepperItem
              [value]="step.value"
              [completed]="setup.completed.includes(step.value)"
              [disabled]="setup.disabled.includes(step.value)"
            >
              <button uiStepperTrigger>
                <span uiStepperIndicator>{{ index + 1 }}</span>
              </button>
              <div uiStepperTitle>{{ step.title }}</div>
              <div uiStepperDescription>{{ step.description }}</div>
              @if (index < f.steps.length - 1) {
                <div uiStepperSeparator></div>
              }
            </li>
          }
        </ol>
        @for (step of f.steps; track step.value) {
          <div *uiStepperPanel="step.value">{{ step.title }} form</div>
        }
        <button uiStepperPrevious>Back</button>
        <button uiStepperNext>Next</button>
      </div>
      <button>After</button>
      <button (click)="controller.setValue('review')">Go to Review</button>
      <output data-testid="changes">{{ changes().join(" ") }}</output>
    </div>
  `,
})
class Fixture {
  readonly f = stepperFixture
  readonly controller = createStepperController()
  readonly setup = stepperOptions()
  readonly changes = state<string[]>([])

  log(change: StepperValueChange) {
    this.changes.set([...this.changes(), `${change.value}:${change.reason}`])
  }
}

function mount(root: HTMLElement) {
  return mountAngular(Fixture, root)
}

export { Fixture, mount }
