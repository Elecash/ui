import {
  Menu,
  MenuArrow,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/solid/menu"
import { render } from "@solidjs/web"
import { For } from "solid-js"
import {
  menuArrowContentOptions,
  menuArrowFixture,
  menuArrowOptions,
} from "tests/fixtures/menu-arrow.ts"

function Fixture() {
  return (
    <div class="fixture">
      <button>Before</button>
      <Menu {...menuArrowOptions()}>
        <MenuTrigger>{menuArrowFixture.trigger}</MenuTrigger>
        <MenuContent class="popup" {...menuArrowContentOptions()}>
          <MenuArrow class="arrow" />
          <For each={menuArrowFixture.items}>
            {(item) => (
              <MenuItem class="item" value={item}>
                {item}
              </MenuItem>
            )}
          </For>
        </MenuContent>
      </Menu>
      <button>After</button>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { Fixture, mount }
