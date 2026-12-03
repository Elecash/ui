# @ui-sdk/react

## 0.1.0-beta.24

### Minor Changes

- 29dd15f: Add `weekdayFormat="two-letter"` to Calendar and Date Picker, for weekday headers like Su and Mo. Where two letters would repeat in a locale, it shows the short names. `weekdayNames()` takes `"two-letter"` too.
- 2433a83: Carousel's root state adds `canPrevious` and `canNext`, and its controller adds `subscribe(listener)`, which calls `listener` whenever the carousel changes and when one attaches or leaves, so the page and whether there's a page either way can show outside the carousel.
- ff41230: Accept `"inline-start"` and `"inline-end"` as a popup's `side`, and as a Drawer's, the same as `"start"` and `"end"`, so CSS logical values work as written.
- e5c01c9: Add `SelectScrollUpArrow` and `SelectScrollDownArrow` (`uiSelectScrollUpArrow` and `uiSelectScrollDownArrow` in Angular, `<ui-select-scroll-up-arrow>` and `<ui-select-scroll-down-arrow>` for web components). Resting the pointer on one scrolls the list that way, and each hides while the list can't scroll further.
- 2276079: Add `thumbAlignment` to Slider. `"edge"` keeps each thumb inside the track: at the minimum its start edge meets the track's start, at the maximum its end edge meets the track's end. It's positioned in CSS with nothing measured, so server markup is right before hydration, and a press still lands the thumb's center under the pointer.

### Patch Changes

- a96bc5e: Export `SelectSharedOptions`, `ComboboxSharedOptions` and `ListboxSharedOptions`, the options that don't depend on `multiple`, for a wrapper component's props. An interface can't extend `SelectOptions`, a union over `multiple`, and Vue's `defineProps` can't resolve it.
- b751b37: OTPInput passes `aria-busy`, `aria-required`, `aria-errormessage` and `aria-details` to its input, with its naming props, instead of to the root.
- Updated @ui-sdk/core to 0.1.0-beta.24

## 0.1.0-beta.23

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.23

## 0.1.0-beta.22

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.22

## 0.1.0-beta.21

### Patch Changes

- 795748d: A `TreeGroup` inside a component of your own, like a styled wrapper, makes its `TreeItem` a branch, as it already does in Solid and Svelte. Before, the item stayed a leaf unless it had `branch`.
- Updated @ui-sdk/core to 0.1.0-beta.21

## 0.1.0-beta.20

### Patch Changes

- 9facdd9: A menu item's shortcut hint shows the Mac keys on a Mac from the first open, like `⌫` for `Backspace`, also when the shortcut has no `mod`.
- 32e8817: A Button rendered through a part's `render`, like a tooltip trigger, shows its pending state again: a merged event handler returns what the element's own handler returns.
- f3c85ae: A part whose props, attributes and the state it reads haven't changed hands React the same element when a root option changes, so a memoized item and everything inside it skip rendering again.
- Updated @ui-sdk/core to 0.1.0-beta.20

## 0.1.0-beta.19

### Patch Changes

- 287cab6: A closed Popover, Hover Card, Dialog, Alert Dialog and Drawer waits for its first use to set itself up, like Menu and Tooltip, unless it has `open`, `defaultOpen`, a `controller` or a `presentation`. Parts that aren't shown take less work to mount in every framework.
- f49311f: Each `ColorPickerInput` in a color picker is its own part, so every one shows the picker's value and takes a typed color, like a field beside the trigger and another in a popover.
- f8f3301: A Menu radio group without a `name` keeps the person's choice after the menu closes and its content unmounts. It's kept by the group's place among the menu's unnamed radio groups, so give a group that's shown only some of the time a `name`.
- a404878: A React Date Picker input whose date the app set reports `null` when it's cleared. Its text no longer changes behind React's back, and every Date Picker input writes its text again after a form reset.
- bceabfe: A Number Input that starts empty reports `null` when it's cleared after a step, instead of keeping the stepped value while the field shows nothing.
- 38cd51d: A part that takes over another part's key in one update binds with its own props, as the docs say for a slot's `bind` and `asleep`, not with the props of the part that held the key before.
- Updated @ui-sdk/core to 0.1.0-beta.19

## 0.1.0-beta.18

### Patch Changes

- 0dbff31: A Checkbox in a Field of its own inside a CheckboxGroup takes that field from the server's HTML on: its label names it and the field's `disabled` disables it, like a checkbox outside a group.
- Updated @ui-sdk/core to 0.1.0-beta.18

## 0.1.0-beta.17

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.17

## 0.1.0-beta.16

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.16

## 0.1.0-beta.15

### Patch Changes

- 59628b2: Content you place inside a component of your own keeps its arrow keys when the root's items arrive after it mounts.
- Updated @ui-sdk/core to 0.1.0-beta.15

## 0.1.0-beta.14

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.14

## 0.1.0-beta.13

### Patch Changes

- e741e64: Mounting a Field, Select, Combobox or Autocomplete inside a synchronous `act()`, like Testing Library's `render`, no longer logs "An update was not wrapped in act(...)". The store writes their parts make as they bind now land in the same commit.
- Updated @ui-sdk/core to 0.1.0-beta.13

## 0.1.0-beta.12

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.12

## 0.1.0-beta.11

### Patch Changes

- Updated @ui-sdk/core to 0.1.0-beta.11

## 0.1.0-beta.10

### Patch Changes

- 81943ed: Give each `FieldDescription` an id of its own, so a control with two descriptions is described by both.
- Updated @ui-sdk/core to 0.1.0-beta.10

## 0.1.0-beta.9

### Patch Changes

- fcb4382: Dialog and Popover content take `inline`, which renders the content (and a dialog's backdrop) where it is in the page instead of the top layer, so it can stay inside a frame. An inline popover is placed by your CSS.
- da25ba4: Combobox, Autocomplete and Listbox controllers take `highlight(value)` and `getHighlighted()`, so code can put the highlight on a particular item, like the row a cascading picker came back from. `onHighlight` fires for it, and the item scrolls into view. While focus is outside a Listbox, `highlight` gives the option the tab stop instead.
- bf17e93: Listbox takes `virtualFocus` to keep focus on the list itself. Arrow keys, Home, End and typing move a highlight, the list points at it with `aria-activedescendant`, and a press chooses an option without moving focus.
- 1a04e0d: Select takes `virtualFocus` to keep focus on the trigger while the list is open, as on a native select. Arrow keys, Home, End and typing move the highlight, the trigger points at it with `aria-activedescendant`, and Tab closes the list and moves on.
- 610e965: Token Input keeps text typed into a server-rendered editor before the page's script runs, and React no longer reports a hydration mismatch for it.
- Updated @ui-sdk/core to 0.1.0-beta.9

## 0.1.0-beta.8

### Patch Changes

- 43ee542: An Autocomplete's `onValueChange` details carry `item`, the chosen suggestion's `value` and `label`, when a suggestion is chosen, so two suggestions with the same label can be told apart. The new `AutocompleteValueChangeDetails` type describes them.
- 192136c: A part's `render` prop takes any React element, like one held in a variable or passed through a prop, whose props React 19 types as `unknown`.
- 13a1ae4: Segmented Control's indicator gets `data-activation-direction`, like Tabs' indicator: `"none"` on its first placement, so a transition can skip it, then which way the checked item moved.
- 7e5834f: The hidden field a Select, Combobox or Listbox renders for its form is now a `<textarea>`, so Enter in the form's one text field submits a form without a submit button, like it does next to a native `<select>`.
- f9c6473: Shortcuts take `repeat: true` to keep running while the keys are held, like `j` moving down a list. Without it, a shortcut still runs once per press.
- Updated @ui-sdk/core to 0.1.0-beta.8

## 0.1.0-beta.7

### Patch Changes

- e154ead: In server-rendered HTML, the control of a Field marked `invalid` now names its first shown error in `aria-describedby`, including a `FieldError` with `match`. Every error shown at once keeps an id of its own.
- d15635d: `Preferences` puts a global preference's value on `<html>` before the first paint when it mounts in the browser, like after a client navigation mounts `<html>` again.
- 9b0f80f: A part takes a `render` element from a Server Component that arrives inside two lazy wrappers, as `next dev` sends it on some routes. It threw "Element type is invalid" there, where a production build worked.
- Updated @ui-sdk/core to 0.1.0-beta.7

## 0.1.0-beta.6

### Patch Changes

- 9265357: A popup that unmounts lets go of its elements at once. React could keep the old popup's elements in memory until the next popup opened.
- Updated dependencies [7cfedda]
- Updated dependencies [2087c1e]
- Updated dependencies [6531579]
- Updated dependencies [6776fc2]
- Updated dependencies [b003f2a]
- Updated dependencies [85ff859]
- Updated dependencies [0e80ddb]
- Updated dependencies [83c1863]
- Updated dependencies [203f75c]
- Updated dependencies [0406bb1]
- Updated dependencies [a63834d]
- Updated dependencies [4a4cfb0]
- Updated dependencies [9525c67]
- Updated dependencies [7709e0c]
- Updated dependencies [dfc8eae]
- Updated dependencies [9fa96f9]
- Updated dependencies [1a703c3]
- Updated dependencies [f64c466]
- Updated dependencies [e844918]
- Updated dependencies [fc6ced5]
- Updated dependencies [c0373e4]
- Updated dependencies [2a961bc]
- Updated dependencies [c705ecf]
- Updated dependencies [0e71042]
- Updated dependencies [33ce1e0]
- Updated dependencies [7695b23]
- Updated dependencies [e1ccd55]
- Updated dependencies [81488c4]
- Updated dependencies [79d482c]
- Updated dependencies [aa4b725]
- Updated dependencies [6efa592]
- Updated dependencies [1885f8c]
- Updated dependencies [6f4f9cf]
- Updated dependencies [605d49f]
- Updated dependencies [740fe4c]
- Updated dependencies [11edd0a]
- Updated dependencies [a108b05]
- Updated dependencies [243bdbf]
- Updated dependencies [f6bb2a7]
- Updated dependencies [ab22cc4]
- Updated dependencies [57e3d0b]
- Updated dependencies [ee3d64a]
- Updated dependencies [7d93609]
- Updated dependencies [94d414e]
- Updated dependencies [c8999f6]
- Updated dependencies [9f2eb57]
  - @ui-sdk/core@0.1.0-beta.6

## 0.1.0-beta.5

### Patch Changes

- Updated dependencies [75c3588]
- Updated dependencies [452f851]
- Updated dependencies [2b4ed26]
- Updated dependencies [8228013]
- Updated dependencies [7bb89c2]
  - @ui-sdk/core@0.1.0-beta.5

## 0.1.0-beta.4

### Patch Changes

- Updated dependencies [4e529d2]
  - @ui-sdk/core@0.1.0-beta.4

## 0.1.0-beta.3

### Patch Changes

- c0a383f: A part given a `render` element from a Server Component no longer throws "Element type is invalid" when React passes the element before its client module has loaded.
- Updated dependencies [a6dc4e0]
- Updated dependencies [220c1a0]
- Updated dependencies [adc59ce]
  - @ui-sdk/core@0.1.0-beta.3

## 0.1.0-beta.2

### Patch Changes

- 04754a0: A disabled or pending `Button` rendered as a router link, like Next.js's `Link`, no longer navigates.
- 3aa0973: A `SelectTrigger` connected through `controller` outside its `Select`, inside a `Field`, takes the field's control id and label in the server HTML, so the `FieldLabel` points at it before the page hydrates.
- Updated dependencies [d699609]
- Updated dependencies [c53df2f]
  - @ui-sdk/core@0.1.0-beta.2

## 0.1.0-beta.1

### Minor Changes

- Initial release
