import {
  Toast,
  ToastProgress,
  ToastRegion,
  ToastTitle,
  createToaster,
} from "@ui-sdk/react/toast"
import * as React from "react"
import { createRoot } from "react-dom/client"
import { toastProgressFixture as f } from "tests/fixtures/toast-progress.ts"

const toast = createToaster()

function Fixture() {
  const [bar, setBar] = React.useState(true)
  return (
    <div className="fixture">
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
      <button onClick={() => setBar(!bar)}>{f.bar}</button>
      <ToastRegion toaster={toast} className="toast-region">
        {() => (
          <Toast className="toast">
            <ToastTitle />
            {bar && <ToastProgress className="toast-progress" />}
          </Toast>
        )}
      </ToastRegion>
    </div>
  )
}

function mount(root: HTMLElement) {
  createRoot(root).render(<Fixture />)
}

export { mount }
