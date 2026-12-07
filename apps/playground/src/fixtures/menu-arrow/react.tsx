import {
  Menu,
  MenuArrow,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/react/menu"
import * as React from "react"
import { createRoot } from "react-dom/client"
import {
  menuArrowContentOptions,
  menuArrowFixture,
  menuArrowOptions,
} from "tests/fixtures/menu-arrow.ts"

function Fixture() {
  return (
    <div className="fixture">
      <button>Before</button>
      <Menu {...menuArrowOptions()}>
        <MenuTrigger>{menuArrowFixture.trigger}</MenuTrigger>
        <MenuContent className="popup" {...menuArrowContentOptions()}>
          <MenuArrow className="arrow" />
          {menuArrowFixture.items.map((item) => (
            <MenuItem key={item} className="item" value={item}>
              {item}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
      <button>After</button>
    </div>
  )
}

function mount(root: HTMLElement) {
  createRoot(root).render(
    <React.StrictMode>
      <Fixture />
    </React.StrictMode>
  )
}

export { Fixture, mount }
