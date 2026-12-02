import * as React from "react"
import { inputHints, keepFocus } from "@ui-sdk/core"
import {
  Field,
  FieldControl,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ui-sdk/react/field"
import { Textarea } from "@ui-sdk/react/textarea"

type Delivery = {
  name: string
  email: string
  phone: string
  street: string
  city: string
  postal: string
  notes: string
}

function Example() {
  const [delivery, setDelivery] = React.useState<Delivery | null>(null)
  const [editing, setEditing] = React.useState(true)
  const root = React.useRef<HTMLDivElement>(null)

  function show(edit: boolean) {
    setEditing(edit)
    keepFocus(
      () =>
        root.current?.querySelector<HTMLElement>("input, [tabindex='-1']") ??
        undefined
    )
  }

  return (
    <div ref={root} data-slot="shipping">
      {editing || !delivery ? (
        <form
          data-slot="shipping-form"
          aria-label="Delivery details"
          onSubmit={(event) => {
            event.preventDefault()
            setDelivery(
              Object.fromEntries(new FormData(event.currentTarget)) as Delivery
            )
            show(false)
          }}
        >
          <FieldSet>
            <FieldLegend>Contact</FieldLegend>
            <FieldGroup>
              <Field name="name">
                <FieldLabel>Full name</FieldLabel>
                <FieldControl
                  {...inputHints("name")}
                  required
                  defaultValue={delivery?.name}
                  placeholder="Robin Hale"
                />
              </Field>
              <Field name="email">
                <FieldLabel>Email</FieldLabel>
                <FieldControl
                  {...inputHints("email")}
                  type="email"
                  required
                  defaultValue={delivery?.email}
                  placeholder="robin@example.com"
                />
              </Field>
              <Field name="phone">
                <FieldLabel>Phone</FieldLabel>
                <FieldControl
                  {...inputHints("tel")}
                  type="tel"
                  defaultValue={delivery?.phone}
                  placeholder="555 0142"
                />
              </Field>
            </FieldGroup>
          </FieldSet>
          <FieldSet>
            <FieldLegend>Shipping address</FieldLegend>
            <FieldGroup>
              <Field name="street">
                <FieldLabel>Street address</FieldLabel>
                <FieldControl
                  {...inputHints("name")}
                  autoComplete="address-line1"
                  required
                  defaultValue={delivery?.street}
                  placeholder="12 Orchard Lane"
                />
              </Field>
              <div data-slot="shipping-row">
                <Field name="city">
                  <FieldLabel>City</FieldLabel>
                  <FieldControl
                    {...inputHints("name")}
                    autoComplete="address-level2"
                    required
                    defaultValue={delivery?.city}
                    placeholder="Maple Hill"
                  />
                </Field>
                <Field name="postal">
                  <FieldLabel>Postal code</FieldLabel>
                  <FieldControl
                    {...inputHints("postal-code")}
                    required
                    defaultValue={delivery?.postal}
                    placeholder="A1B 2C3"
                  />
                </Field>
              </div>
              <Field name="notes">
                <FieldLabel>Delivery notes</FieldLabel>
                <Textarea
                  {...inputHints("message", { enter: "enter" })}
                  rows={2}
                  defaultValue={delivery?.notes}
                  placeholder="Leave it by the side gate."
                />
              </Field>
            </FieldGroup>
          </FieldSet>
          <div data-slot="row">
            <button type="submit" data-variant="solid">
              Save Address
            </button>
          </div>
        </form>
      ) : (
        <div data-slot="shipping-saved">
          <h3 tabIndex={-1}>Delivering to</h3>
          <address>
            <strong>{delivery.name}</strong>
            <span>{delivery.street}</span>
            <span>
              {delivery.city}, {delivery.postal}
            </span>
          </address>
          <p data-slot="hint">
            {[delivery.email, delivery.phone].filter(Boolean).join(" · ")}
          </p>
          {delivery.notes && <p data-slot="hint">“{delivery.notes}”</p>}
          <button type="button" onClick={() => show(true)}>
            Edit Address
          </button>
        </div>
      )}
    </div>
  )
}

export { Example }
