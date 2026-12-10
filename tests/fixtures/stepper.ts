// What every Stepper fixture renders, in this order. Labels, values and
// order are the contract the specs rely on, so change them here and nowhere else.
const stepperFixture = {
  label: "Checkout",
  steps: [
    { value: "address", title: "Address", description: "Where it ships" },
    { value: "shipping", title: "Shipping", description: "How fast it comes" },
    { value: "payment", title: "Payment", description: "How you pay" },
    { value: "review", title: "Review", description: "Check and place it" },
  ],
} as const

type StepperFixtureStep = (typeof stepperFixture.steps)[number]

// Stepper options a spec can set through the URL: ?orientation=vertical
// &linear=false&loop=false&value=payment, and which steps are
// &completed=shipping or &disabled=payment.
function stepperOptions() {
  const params = new URLSearchParams(location.search)
  const orientation = params.get("orientation")
  const value = params.get("value")
  return {
    options: {
      ...(orientation && {
        orientation: orientation as "horizontal" | "vertical",
      }),
      ...(params.get("linear") === "false" && { linear: false }),
      ...(params.get("loop") === "false" && { loop: false }),
      ...(value && { defaultValue: value }),
    },
    completed: params.getAll("completed"),
    disabled: params.getAll("disabled"),
  }
}

export { stepperFixture, stepperOptions, type StepperFixtureStep }
