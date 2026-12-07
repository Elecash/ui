import {
  Toast,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/solid/toast"
import { render } from "@solidjs/web"
import { createSignal, Show } from "solid-js"
import { toastProgressFixture as f } from "tests/fixtures/toast-progress.ts"

function Fixture() {
  const toast = createToaster()
  const [bar, setBar] = createSignal(true)
  return (
    <div class="fixture">
      <button>Before</button>
      <button
        onClick={() => toast(f.title, { id: f.id, duration: f.duration })}
      >
        {f.show}
      </button>
      <button onClick={() => toast(f.kept, { duration: Infinity })}>
        {f.keep}
      </button>
      <button onClick={() => toast.update(f.id, { title: f.updated })}>
        {f.update}
      </button>
      <button onClick={() => setBar(!bar())}>{f.bar}</button>
      <ToastRegion toaster={toast} class="toast-region">
        {() => (
          <Toast class="toast">
            <ToastTitle />
            <Show when={bar()}>
              <ToastProgress class="toast-progress" />
            </Show>
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}

function mount(root: HTMLElement) {
  render(() => <Fixture />, root)
}

export { mount }
