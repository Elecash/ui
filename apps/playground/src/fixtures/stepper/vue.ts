import { createApp } from "vue"
import StepperFixture from "./StepperFixture.vue"

function mount(root: HTMLElement) {
  createApp(StepperFixture).mount(root)
}

export { mount }
