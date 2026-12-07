import { hydrateFixture } from "../../ssr/angular-hydrate"
import { Fixture } from "./angular"

function mount(root: HTMLElement) {
  return hydrateFixture(root, Fixture)
}

export { Fixture, mount }
