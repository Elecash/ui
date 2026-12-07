import { Directive, ElementRef, inject, InjectionToken } from "@angular/core"
import type { otpInput } from "@ui-sdk/core/otp-input"
import { useJoinField } from "./field-context.ts"
import { bindAttributes } from "./text.ts"
import { usePart, type PrimitiveHandle } from "./use-primitive.ts"

type OTPInputScope = {
  handle: PrimitiveHandle<typeof otpInput>
  /** The attributes the author wrote on the root, which its input takes. */
  moved: Record<string, string>
  /** The attributes the author bound on the root, which its input takes. */
  named: () => Record<string, string | undefined>
}

const OTPInputScope = new InjectionToken<OTPInputScope>("ui-sdk otp input")

// A field writes these on its control itself, so its values win.
const fieldAttributes = ["aria-labelledby", "aria-describedby", "aria-invalid"]

// The one real input, over the slots, which takes focus and joins the field.
@Directive({ selector: "input[uiOTPInputControl]" })
class OTPInputControl {
  constructor() {
    const root = inject(OTPInputScope)
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement
    for (const [name, value] of Object.entries(root.moved)) {
      el.setAttribute(name, value)
    }
    const field = useJoinField(() => ({
      id: root.moved["id"],
      describedBy: root.named()["aria-describedby"],
      label: root.named()["aria-label"],
    }))
    bindAttributes(
      el,
      root.named,
      (name) => !!field && fieldAttributes.includes(name)
    )
    usePart(root.handle, "control", undefined, { joined: field?.joined })
  }
}

export { OTPInputControl, OTPInputScope }
