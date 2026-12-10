import "@ui-sdk/web/stepper"
import { Check, createElement } from "lucide"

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

function mount(root: HTMLElement) {
  const check = createElement(Check, { "aria-hidden": "true" }).outerHTML
  root.innerHTML = `
    <ui-stepper aria-label="Checkout">
      <ui-stepper-list>
        ${steps
          .map(
            (step, index) => `
              <ui-stepper-item value="${step.value}">
                <ui-stepper-trigger>
                  <button type="button">
                    <ui-stepper-indicator><span>${index + 1}</span>${check}</ui-stepper-indicator>
                  </button>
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
            `<ui-stepper-panel value="${step.value}">${step.content}</ui-stepper-panel>`
        )
        .join("")}
      <div data-slot="row">
        <ui-stepper-previous><button type="button">Back</button></ui-stepper-previous>
        <ui-stepper-next><button type="button" data-variant="solid">Next</button></ui-stepper-next>
      </div>
    </ui-stepper>
  `
}

export { mount }
