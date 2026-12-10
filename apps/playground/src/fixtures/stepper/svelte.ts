import { mount as mountComponent } from "svelte"
import StepperFixture from "./StepperFixture.svelte"

function mount(root: HTMLElement) {
  mountComponent(StepperFixture, { target: root })
}

export { mount }
