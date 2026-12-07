import { hydrateFixture } from "../../svelte-ssr"
import DialogViewportFixture from "./DialogViewportFixture.svelte"

function mount(root: HTMLElement) {
  return hydrateFixture(root, "dialog-viewport", DialogViewportFixture, {})
}

export { mount }
