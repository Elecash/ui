import * as React from "react"
import { inputHints, keepFocus } from "@ui-sdk/core"
import { Field, FieldControl, FieldLabel } from "@ui-sdk/react/field"
import { CheckIcon } from "lucide-react"

const order = [
  { item: "Linen apron", price: "$32.00" },
  { item: "Oak spoons", price: "$16.00" },
  { item: "Shipping", price: "Free" },
]

const total = "$48.00"

const groups = {
  card: (digits: string) => digits.slice(0, 16).replace(/(.{4})(?=.)/g, "$1 "),
  expiry: (digits: string) =>
    digits.slice(0, 4).replace(/(.{2})(?=.)/, "$1 / "),
  code: (digits: string) => digits.slice(0, 4),
}

const digitsIn = (text: string) => text.replace(/\D/g, "")

function group(
  event: React.FormEvent<HTMLInputElement>,
  kind: keyof typeof groups
) {
  const input = event.currentTarget
  const { inputType } = event.nativeEvent as InputEvent
  const before = digitsIn(input.value.slice(0, input.selectionStart ?? 0))
  input.value = groups[kind](digitsIn(input.value))
  let caret = 0
  while (
    caret < input.value.length &&
    digitsIn(input.value.slice(0, caret)).length < before.length
  ) {
    caret += 1
  }
  if (inputType === "deleteContentForward") {
    caret += input.value.slice(caret).search(/\d|$/)
  }
  input.setSelectionRange(caret, caret)
}

function Example() {
  const [receipt, setReceipt] = React.useState<string | null>(null)
  const email = React.useRef<HTMLInputElement>(null)
  const thanks = React.useRef<HTMLHeadingElement>(null)

  return (
    <div data-slot="payment">
      <section data-slot="payment-summary" aria-label="Order summary">
        <h3>Order summary</h3>
        <ul>
          {order.map(({ item, price }) => (
            <li key={item} data-slot="payment-line">
              <span>{item}</span>
              <span>{price}</span>
            </li>
          ))}
        </ul>
        <p data-slot="payment-total">
          <span>Total</span>
          <span>{total}</span>
        </p>
      </section>
      {receipt ? (
        <div data-slot="payment-receipt">
          <CheckIcon aria-hidden="true" />
          <h3 ref={thanks} tabIndex={-1}>
            Payment received
          </h3>
          <p data-slot="hint">We sent a receipt to {receipt}.</p>
          <button
            type="button"
            onClick={() => {
              setReceipt(null)
              keepFocus(() => email.current ?? undefined)
            }}
          >
            Start Over
          </button>
        </div>
      ) : (
        <form
          data-slot="payment-form"
          aria-label="Payment"
          onKeyDown={(event) => {
            if (
              event.key !== "Enter" ||
              event.nativeEvent.isComposing ||
              !(event.target instanceof HTMLInputElement)
            ) {
              return
            }
            const fields = [...event.currentTarget.querySelectorAll("input")]
            const next = fields[fields.indexOf(event.target) + 1]
            if (next) {
              event.preventDefault()
              next.focus()
            }
          }}
          onSubmit={(event) => {
            event.preventDefault()
            setReceipt(String(new FormData(event.currentTarget).get("email")))
            keepFocus(() => thanks.current ?? undefined)
          }}
        >
          <Field name="email">
            <FieldLabel>Email</FieldLabel>
            <FieldControl
              {...inputHints("email", { enter: "next" })}
              ref={email}
              type="email"
              required
              placeholder="robin@example.com"
            />
          </Field>
          <Field name="card">
            <FieldLabel>Card number</FieldLabel>
            <FieldControl
              {...inputHints("numeric", { enter: "next" })}
              autoComplete="cc-number"
              required
              pattern="(\d{4} ){3}\d{4}"
              placeholder="1234 1234 1234 1234"
              onInput={(event) => group(event, "card")}
            />
          </Field>
          <div data-slot="payment-row">
            <Field name="expiry">
              <FieldLabel>Expiry</FieldLabel>
              <FieldControl
                {...inputHints("numeric", { enter: "next" })}
                autoComplete="cc-exp"
                required
                pattern="\d{2} / \d{2}"
                placeholder="MM / YY"
                onInput={(event) => group(event, "expiry")}
              />
            </Field>
            <Field name="code">
              <FieldLabel>Security code</FieldLabel>
              <FieldControl
                {...inputHints("numeric", { enter: "next" })}
                autoComplete="cc-csc"
                required
                pattern="\d{3,4}"
                placeholder="123"
                onInput={(event) => group(event, "code")}
              />
            </Field>
            <Field name="postal">
              <FieldLabel>Postal code</FieldLabel>
              <FieldControl
                {...inputHints("postal-code", { enter: "done" })}
                required
                placeholder="A1B 2C3"
              />
            </Field>
          </div>
          <button type="submit" data-variant="solid">
            Pay {total}
          </button>
        </form>
      )}
    </div>
  )
}

export { Example }
