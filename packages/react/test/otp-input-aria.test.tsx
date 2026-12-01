import { renderToString } from "react-dom/server"
import { expect, test } from "vitest"
import { OTPInput, OTPInputGroup, OTPInputSlot } from "../src/otp-input"

test("the aria props for a field go to the input, not the root", () => {
  const html = renderToString(
    <OTPInput
      aria-label="Code"
      aria-busy
      aria-required
      aria-errormessage="code-error"
      aria-details="code-help"
      maxLength={2}
    >
      <OTPInputGroup>
        <OTPInputSlot index={0} />
        <OTPInputSlot index={1} />
      </OTPInputGroup>
    </OTPInput>
  )
  const input = html.match(/<input[^>]*>/)![0]
  expect(input).toContain('aria-busy="true"')
  expect(input).toContain('aria-required="true"')
  expect(input).toContain('aria-errormessage="code-error"')
  expect(input).toContain('aria-details="code-help"')
  expect(html.replace(input, "")).not.toMatch(/aria-busy|aria-details/)
})
