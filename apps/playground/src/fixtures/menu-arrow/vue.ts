import { createApp } from "vue"
import MenuArrowFixture from "./MenuArrowFixture.vue"

function mount(root: HTMLElement) {
  createApp(MenuArrowFixture).mount(root)
}

export { mount }
