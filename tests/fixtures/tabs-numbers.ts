// The contract of the tabs-numbers fixtures: tabs valued 1, 2 and 3, with 2
// selected at first. Page: Before, the tab list, the panels, and a "Last action"
// status that says each change's type and value, like "number:3".
const tabsNumbersFixture = {
  label: "Steps",
  defaultValue: 2,
  tabs: [
    { value: 1, label: "Cart", content: "Review your cart." },
    { value: 2, label: "Shipping", content: "Where should it go?" },
    { value: 3, label: "Payment", content: "How would you like to pay?" },
  ],
}

const describeChange = (value: unknown) => `${typeof value}:${value}`

export { describeChange, tabsNumbersFixture }
