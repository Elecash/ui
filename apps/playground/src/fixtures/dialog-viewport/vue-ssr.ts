import { hydrateFixture } from "../../ssr/vue-hydrate"
import DialogViewportFixture from "./DialogViewportFixture.vue"

function mount(root: HTMLElement) {
  return hydrateFixture(root, DialogViewportFixture)
}

export { DialogViewportFixture as Fixture, mount }
