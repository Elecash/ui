import * as React from "react"
import { inputHints, keepFocus } from "@ui-sdk/core"
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@ui-sdk/react/field"
import { CheckIcon } from "lucide-react"

function Example() {
  const [step, setStep] = React.useState<"phone" | "code" | "done">("phone")
  const [phone, setPhone] = React.useState("")
  const card = React.useRef<HTMLDivElement>(null)
  const title = React.useId()

  function show(next: typeof step) {
    setStep(next)
    keepFocus(
      () =>
        card.current?.querySelector<HTMLElement>("input, [tabindex='-1']") ??
        undefined
    )
  }

  return (
    <div data-slot="passcode">
      <div ref={card} data-slot="passcode-card">
        {step === "phone" && (
          <form
            key="phone"
            aria-labelledby={title}
            onSubmit={(event) => {
              event.preventDefault()
              setPhone(String(new FormData(event.currentTarget).get("phone")))
              show("code")
            }}
          >
            <h3 id={title}>Sign in</h3>
            <Field name="phone">
              <FieldLabel>Phone number</FieldLabel>
              <FieldControl
                {...inputHints("tel", { enter: "go" })}
                type="tel"
                required
                defaultValue={phone}
                placeholder="555 0142"
              />
              <FieldDescription>
                We'll text you a code to sign in.
              </FieldDescription>
            </Field>
            <button type="submit" data-variant="solid">
              Send Code
            </button>
          </form>
        )}
        {step === "code" && (
          <form
            key="code"
            aria-labelledby={title}
            onSubmit={(event) => {
              event.preventDefault()
              show("done")
            }}
          >
            <h3 id={title}>Enter your code</h3>
            <Field name="code">
              <FieldLabel>Verification code</FieldLabel>
              <FieldControl
                {...inputHints("one-time-code", { enter: "done" })}
                required
                pattern="\d{6}"
                maxLength={6}
                placeholder="000000"
              />
              <FieldDescription>We sent 6 digits to {phone}.</FieldDescription>
              <FieldError>Enter the 6 digits from the message.</FieldError>
            </Field>
            <button type="submit" data-variant="solid">
              Verify
            </button>
            <button
              type="button"
              data-variant="ghost"
              onClick={() => show("phone")}
            >
              Use a Different Number
            </button>
          </form>
        )}
        {step === "done" && (
          <div data-slot="passcode-done">
            <CheckIcon aria-hidden="true" />
            <h3 tabIndex={-1}>You're signed in</h3>
            <p data-slot="hint">Welcome back.</p>
            <button
              type="button"
              onClick={() => {
                setPhone("")
                show("phone")
              }}
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export { Example }
