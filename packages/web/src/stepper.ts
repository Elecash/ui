import { stepper } from "@ui-sdk/core/stepper"
import { createParts, wrappedButton } from "./define-element"

const wrapper = { display: "contents" as const, target: wrappedButton }

// <ui-stepper> and its parts. The trigger, previous and next wrap your own
// <button>, so native button behavior stays.
function defineStepperElements() {
  createParts(stepper, {
    root: {
      tag: "ui-stepper",
      display: "block",
      defaults: { linear: true, loop: true },
      // Setting `value` moves to any step, like a controlled value, with no
      // `valuechange`.
      state: {
        value: {
          get: (api) => api.getValue(),
          set: (api, value) => api.internal.place(value),
        },
      },
      api: ["getValue", "setValue", "next", "previous", "focus"],
    },
    list: { tag: "ui-stepper-list", display: "block" },
    item: { tag: "ui-stepper-item", display: "block" },
    trigger: { tag: "ui-stepper-trigger", ...wrapper },
    indicator: "ui-stepper-indicator",
    separator: { tag: "ui-stepper-separator", display: "block" },
    title: { tag: "ui-stepper-title", display: "block" },
    description: { tag: "ui-stepper-description", display: "block" },
    panel: { tag: "ui-stepper-panel", display: "block" },
    previous: { tag: "ui-stepper-previous", ...wrapper },
    next: { tag: "ui-stepper-next", ...wrapper },
  })
}

export { defineStepperElements }
