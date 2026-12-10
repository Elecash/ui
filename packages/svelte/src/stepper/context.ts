import { getContext } from "svelte"

// The value of the step a trigger, indicator, separator, title or
// description belongs to.
const ItemKey = Symbol("stepper-item")

type ItemContext = {
  value: () => string
}

function useItem() {
  const item = getContext<ItemContext | undefined>(ItemKey)
  if (!item) {
    throw new Error(
      "Stepper triggers, indicators, separators, titles and descriptions must be used inside <StepperItem>."
    )
  }
  return item
}

export { type ItemContext, ItemKey, useItem }
