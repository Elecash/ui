import { renderToString } from "@vue/server-renderer"
import { expect, test } from "vitest"
import { createSSRApp, h } from "vue"
import { OTPInput, OTPInputGroup, OTPInputSlot } from "../src/otp-input"

test("the aria attributes for a field go to the input, not the root", async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(
          OTPInput,
          {
            "aria-label": "Code",
            "aria-busy": "true",
            "aria-details": "code-help",
            maxLength: 2,
          },
          () =>
            h(OTPInputGroup, null, () => [
              h(OTPInputSlot, { index: 0 }),
              h(OTPInputSlot, { index: 1 }),
            ])
        ),
    })
  )
  const input = html.match(/<input[^>]*>/)![0]
  expect(input).toContain('aria-busy="true"')
  expect(input).toContain('aria-details="code-help"')
  expect(html.replace(input, "")).not.toMatch(/aria-busy|aria-details/)
})
