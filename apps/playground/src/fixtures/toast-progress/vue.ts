import { createApp } from "vue"
import ToastProgressFixture from "./ToastProgressFixture.vue"

function mount(root: HTMLElement) {
  createApp(ToastProgressFixture).mount(root)
}

export { mount }
