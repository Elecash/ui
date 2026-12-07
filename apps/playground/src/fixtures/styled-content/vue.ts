import { createApp } from "vue"
import StyledContentFixture from "./StyledContentFixture.vue"

function mount(root: HTMLElement) {
  createApp(StyledContentFixture).mount(root)
}

export { mount }
