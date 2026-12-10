import "@ui-sdk/web/stepper"
import { log } from "../../../shared/web/log"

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

function mount(root: HTMLElement) {
  root.innerHTML = `
    <div data-slot="stack">
      <div data-slot="controls">
        <button type="button">Skip to Invite</button>
      </div>
      <ui-stepper aria-label="Setup" orientation="vertical" loop="false" default-value="account">
        <ui-stepper-list>
          ${steps
            .map(
              (step, index) => `
                <ui-stepper-item value="${step.value}"${step.completed ? " completed" : ""}${step.disabled ? " disabled" : ""}>
                  <ui-stepper-trigger>
                    <button type="button"><ui-stepper-indicator>${index + 1}</ui-stepper-indicator></button>
                  </ui-stepper-trigger>
                  <ui-stepper-title>${step.title}</ui-stepper-title>
                  <ui-stepper-description>${step.description}</ui-stepper-description>
                  ${index < steps.length - 1 ? "<ui-stepper-separator></ui-stepper-separator>" : ""}
                </ui-stepper-item>`
            )
            .join("")}
        </ui-stepper-list>
        ${steps
          .map(
            (step) =>
              `<ui-stepper-panel value="${step.value}">${step.title} settings.</ui-stepper-panel>`
          )
          .join("")}
        <div data-slot="row">
          <ui-stepper-previous><button type="button">Back</button></ui-stepper-previous>
          <ui-stepper-next><button type="button" data-variant="solid">Next</button></ui-stepper-next>
        </div>
      </ui-stepper>
    </div>
  `
  const stepper = root.querySelector("ui-stepper")!
  stepper.addEventListener("valuechange", (event) => {
    const { value, reason } = event.detail
    log(root, `value: ${value} (${reason})`)
  })
  root
    .querySelector('[data-slot="controls"] button')!
    .addEventListener("click", () => stepper.api.setValue("invite"))
}

export { mount }
