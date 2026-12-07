import { createApp } from "vue"
import DialogViewportFixture from "./DialogViewportFixture.vue"

function mount(root: HTMLElement) {
  createApp(DialogViewportFixture).mount(root)
}

export { mount }
