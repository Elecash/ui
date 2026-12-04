import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover"
import * as React from "react"
import { createRoot } from "react-dom/client"

function Fixture() {
  return (
    <div className="fixture">
      <button>Before</button>
      <Dialog>
        <DialogTrigger>Edit profile</DialogTrigger>
        <DialogBackdrop className="dialog-backdrop" />
        <DialogContent className="dialog">
          <DialogTitle className="title">Profile settings</DialogTitle>
          <Menu>
            <MenuTrigger>Options</MenuTrigger>
            <MenuContent className="menu">
              <MenuItem>Rename</MenuItem>
              <MenuItem>Duplicate</MenuItem>
            </MenuContent>
          </Menu>
          <Popover modal>
            <PopoverTrigger>Details</PopoverTrigger>
            <PopoverContent className="popover">
              <PopoverTitle>Profile details</PopoverTitle>
              <button>Copy</button>
            </PopoverContent>
          </Popover>
        </DialogContent>
      </Dialog>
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

export { mount }
