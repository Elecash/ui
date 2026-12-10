import { stepperFixture as f, stepperOptions } from "tests/fixtures/stepper.ts"

async function mount(root: HTMLElement) {
  const { options, completed, disabled } = stepperOptions()
  const flag = (on: boolean, name: string) => (on ? ` ${name}` : "")
  root.innerHTML = `
    <div class="fixture">
      <button>Before</button>
      <ui-stepper class="stepper" aria-label="${f.label}">
        <ui-stepper-list>
          ${f.steps
            .map(
              (step, index) => `
            <ui-stepper-item value="${step.value}"${flag(completed.includes(step.value), "completed")}${flag(disabled.includes(step.value), "disabled")}>
              <ui-stepper-trigger><button><ui-stepper-indicator>${index + 1}</ui-stepper-indicator></button></ui-stepper-trigger>
              <ui-stepper-title>${step.title}</ui-stepper-title>
              <ui-stepper-description>${step.description}</ui-stepper-description>
              ${index < f.steps.length - 1 ? "<ui-stepper-separator></ui-stepper-separator>" : ""}
            </ui-stepper-item>`
            )
            .join("")}
        </ui-stepper-list>
        ${f.steps
          .map(
            (step) =>
              `<ui-stepper-panel value="${step.value}">${step.title} form</ui-stepper-panel>`
          )
          .join("")}
        <ui-stepper-previous><button>Back</button></ui-stepper-previous>
        <ui-stepper-next><button>Next</button></ui-stepper-next>
      </ui-stepper>
      <button>After</button>
      <button id="review">Go to Review</button>
      <output data-testid="changes"></output>
    </div>
  `
  const stepper = root.querySelector("ui-stepper")!
  if (options.orientation) {
    stepper.setAttribute("orientation", options.orientation)
  }
  if (options.linear === false) {
    stepper.setAttribute("linear", "false")
  }
  if (options.loop === false) {
    stepper.setAttribute("loop", "false")
  }
  if (options.defaultValue) {
    stepper.setAttribute("default-value", options.defaultValue)
  }
  await import("@ui-sdk/web/stepper")
  const output = root.querySelector("output")!
  stepper.addEventListener("valuechange", (event) => {
    output.textContent = [
      output.textContent,
      `${event.detail.value}:${event.detail.reason}`,
    ]
      .filter(Boolean)
      .join(" ")
  })
  root
    .querySelector("#review")!
    .addEventListener("click", () => stepper.api.setValue("review"))
}

export { mount }
