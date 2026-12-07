import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogViewport,
} from "@ui-sdk/solid/dialog"
import { render } from "@solidjs/web"
import { Show } from "solid-js"
import {
  dialogViewportContentOptions,
  dialogViewportFixture,
  dialogViewportOptions,
  dialogViewportWrapped,
} from "tests/fixtures/dialog-viewport.ts"
import { recordOpenChange } from "../dialog/shared"

const { nested } = dialogViewportFixture

function Fixture() {
  const page = () => (
    <DialogContent class="dialog-page">
      <DialogTitle class="title">{dialogViewportFixture.title}</DialogTitle>
      <p class="long">{dialogViewportFixture.long}</p>
      <Dialog
        onOpenChange={(open, details) =>
          recordOpenChange("nested", open, details)
        }
      >
        <DialogTrigger>{nested.trigger}</DialogTrigger>
        <DialogContent class="dialog">
          <DialogTitle class="title">{nested.title}</DialogTitle>
          <DialogClose>{nested.close}</DialogClose>
        </DialogContent>
      </Dialog>
      <DialogClose>{dialogViewportFixture.close}</DialogClose>
    </DialogContent>
  )
  return (
    <div class="fixture">
      <button>Before</button>
      <Dialog
        {...dialogViewportOptions()}
        onOpenChange={(open, details) =>
          recordOpenChange("dialog", open, details)
        }
      >
        <DialogTrigger>{dialogViewportFixture.trigger}</DialogTrigger>
        <DialogBackdrop class="dialog-backdrop" />
        <DialogViewport
          class="dialog-viewport"
          {...dialogViewportContentOptions()}
        >
          <Show when={dialogViewportWrapped()} fallback={page()}>
            <div class="dialog-center">{page()}</div>
          </Show>
        </DialogViewport>
      </Dialog>
      <button>After</button>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { Fixture, mount }
