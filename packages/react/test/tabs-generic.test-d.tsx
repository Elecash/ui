import { createTabsController, Tabs, TabsTab } from "../src/tabs"

// `T` comes from `value`, and reaches `onValueChange` and the root's state.
;<Tabs
  value="account"
  onValueChange={(value) => {
    const known: "account" | null = value
    // @ts-expect-error `value` is "account" or null, not a number.
    const wrong: number = value
    void known
    void wrong
  }}
  className={(state) => (state.value === "account" ? "on" : "off")}
>
  <TabsTab value="account">Account</TabsTab>
</Tabs>
// A number value makes `T` a number.
;<Tabs
  defaultValue={1}
  onValueChange={(value) => {
    const known: number | null = value
    // @ts-expect-error `value` is a number or null, not a string.
    const wrong: string = value
    void known
    void wrong
  }}
>
  <TabsTab value={1}>Account</TabsTab>
</Tabs>
// A number controller makes `T` a number too, and reaches the root's state.
;<Tabs
  controller={createTabsController<number>()}
  onValueChange={(value) => void (value satisfies number | null)}
  className={(state) => (state.value === 1 ? "on" : "off")}
/>
// Without a value, it's any string.
;<Tabs onValueChange={(value) => value?.toUpperCase()} />
// @ts-expect-error `loop` is a boolean.
;<Tabs loop="yes" />
