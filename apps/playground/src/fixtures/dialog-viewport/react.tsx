import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogViewport,
} from "@ui-sdk/react/dialog"
import * as React from "react"
import { createRoot } from "react-dom/client"
import {
  dialogViewportContentOptions,
  dialogViewportFixture,
  dialogViewportOptions,
  dialogViewportWrapped,
} from "tests/fixtures/dialog-viewport.ts"
import { recordOpenChange } from "../dialog/shared"

const { nested } = dialogViewportFixture

function Fixture() {
  const page = (
    <DialogContent className="dialog-page">
      <DialogTitle className="title">{dialogViewportFixture.title}</DialogTitle>
      <p className="long">{dialogViewportFixture.long}</p>
      <Dialog
        onOpenChange={(open, details) =>
          recordOpenChange("nested", open, details)
        }
      >
        <DialogTrigger>{nested.trigger}</DialogTrigger>
        <DialogContent className="dialog">
          <DialogTitle className="title">{nested.title}</DialogTitle>
          <DialogClose>{nested.close}</DialogClose>
        </DialogContent>
      </Dialog>
      <DialogClose>{dialogViewportFixture.close}</DialogClose>
    </DialogContent>
  )
  return (
    <div className="fixture">
      <button>Before</button>
      <Dialog
        {...dialogViewportOptions()}
        onOpenChange={(open, details) =>
          recordOpenChange("dialog", open, details)
        }
      >
        <DialogTrigger>{dialogViewportFixture.trigger}</DialogTrigger>
        <DialogBackdrop className="dialog-backdrop" />
        <DialogViewport
          className="dialog-viewport"
          {...dialogViewportContentOptions()}
        >
          {dialogViewportWrapped() ? (
            <div className="dialog-center">{page}</div>
          ) : (
            page
          )}
        </DialogViewport>
      </Dialog>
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
