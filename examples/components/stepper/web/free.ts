import "@ui-sdk/web/stepper"

const steps = [
  { value: "basics", title: "Basics" },
  { value: "details", title: "Details" },
  { value: "media", title: "Media" },
  { value: "publish", title: "Publish" },
]

function mount(root: HTMLElement) {
  root.innerHTML = `
    <ui-stepper aria-label="New listing" linear="false" default-value="details">
      <ui-stepper-list>
        ${steps
          .map(
            (step, index) => `
              <ui-stepper-item value="${step.value}">
                <ui-stepper-trigger>
                  <button type="button">
                    <ui-stepper-indicator>${index + 1}</ui-stepper-indicator>
                  </button>
                </ui-stepper-trigger>
                <ui-stepper-title>${step.title}</ui-stepper-title>
                ${index < steps.length - 1 ? "<ui-stepper-separator></ui-stepper-separator>" : ""}
              </ui-stepper-item>`
          )
          .join("")}
      </ui-stepper-list>
      ${steps
        .map(
          (step) =>
            `<ui-stepper-panel value="${step.value}">${step.title} of the listing.</ui-stepper-panel>`
        )
        .join("")}
    </ui-stepper>
  `
}

export { mount }
