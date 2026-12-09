import { createApp } from "vue"
import InputGroupStateFixture from "./InputGroupStateFixture.vue"

function mount(root: HTMLElement) {
  createApp(InputGroupStateFixture).mount(root)
}

export { mount }
