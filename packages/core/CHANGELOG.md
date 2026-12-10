# @ui-sdk/core

## 0.1.0-beta.26

### Patch Changes

- fbf118b: The agent tells a range Date Picker or Calendar's value is `[start, end]`: `query` says so, and `setValue` with one date says so instead of not taking. A single Date Picker's `query` no longer says its items show while it's open.
- cdfe1d6: A looping carousel keeps slides coming on both sides during a long mouse or pen drag, instead of running out until the drag lets go.
- c34f0af: A `hiddenUntilFound` panel hidden and shown again in one framework render, like Tabs switching away and back in one React batch, no longer stays `hidden="until-found"`.
- 1237923: A Menu closed by a press on something that can't take focus, like blank space or plain text, now returns focus to its trigger, as other popups do. A press on something focusable still leaves focus there. In Firefox, a popup that keeps an outside press from reaching the page now returns focus too.
- e84e44f: A required radio group shows its field's error when each radio sits in a field of its own.
- 0a10d3b: A Trigger Menu in a Token Input opens when the owner cancels the change that typed its trigger and writes the same value back.
- c6d02cc: A Trigger Menu's list keeps showing the items that matched while it animates out, instead of every item.

## 0.1.0-beta.25

### Minor Changes

- 48900d3: Press a part with a `press` and the `button` role, or no role and an element with `role="button"`, on Enter and Space when it renders as something other than a native button, like a `<div>` or an SVG `<g>`.

  For triggers rendered that way: Space now presses as the key comes up, like a native button, on Accordion, Collapsible, Navigation Menu, Menu, Popover, Dialog, Alert Dialog and Drawer triggers. Date Picker's trigger takes Enter and Space. Enter on an open Menu trigger closes it. Enter on a popup trigger rendered as a link follows the link. Popover, Dialog, Drawer, Navigation Menu and Date Picker triggers get `role="button"` and a tab stop when they can't take focus. A popup's link trigger stays a link.

  If you handled Enter or Space yourself on a non-button part with a `press`, remove it, or call `event.preventDefault()` to keep only yours: otherwise it presses twice.

- 11ee2cb: Carousel sets `--carousel-page-height` on its root, the height of the tallest slide on the current page, so a viewport can follow its slides' height.
- 85f8589: Add `DialogViewport` (`uiDialogViewport` in Angular, `<ui-dialog-viewport>` for web components): a full-screen element around the content, which goes into the top layer in its place. Give it `overflow-y: auto` to scroll a dialog taller than the screen over the page. A press on it outside the content is an outside press.
- e9dd547: `createReorder` and `createTransfer` take a `step` option that runs each change to what the list shows: picking an item up, each move, the drop and putting it back. It receives `commit`, which writes the change, so you can measure the items before and after it and make them glide to their new places. A pointer drop in `createReorder` lets go of `--drag-x` and `--drag-y` inside the same step, so the dropped item can glide from under the pointer. Without `step`, nothing changes.
- ec55c6a: Menu has an Arrow part, `MenuArrow`, like Popover, Select and Tooltip. Put it inside the content and it points at the trigger from the side the menu landed on, with `data-side`, `data-align` and `data-arrow-clamped`. `arrowPadding` on the content, which had no arrow to act on, now keeps it away from the corners. It isn't rendered while the menu shows as a sheet. A menu without the part ships none of its code.
- 7bbbbf3: Rating takes `previewOnHover`. Set it to `false` to keep showing the score while a pointer moves over the stars.
- 6295f0c: A double-click on a Resizable handle with no collapsible panel beside it puts the handle back where the layout started, with the reason `"handle-reset"`.
- 551f0d4: Keep a roving group's move to an item that renders later, like a virtualized row, until it renders, and add `reveal` to `createRovingFocus` to scroll it in. Roving focus, grid focus and listboxes give such a wait up once focus lands elsewhere or a key or the page is pressed.
- c5672f8: Add `initialFocus` and `finalFocus` to Select's content, with the same values as on Popover. `initialFocus` wins over Select's own choice of the selected item or the search field, and over a tap focusing the list, so a searchable select can focus its search field on touch. `finalFocus` chooses where focus goes when the list closes. Left unset, focus works as before.
- ea96a17: A toast stack stays expanded and paused while a toast you closed under the pointer animates out, and expands on focus only when it comes from the keyboard or a screen reader, so a click on a toast's button no longer holds it open. To keep it open after a click, set `expanded`.
- 82f8826: A toast now carries `--toast-duration`, how long its timer runs, and `data-paused` while its timer is paused, with `paused` in its state. A new `ToastProgress` part is the bar that goes with them: time its animation with the variable and pause it under its own `data-paused`. It goes back to its start when the timer restarts, on an update or when `onDismiss` cancels a timeout, and it isn't rendered for a toast that stays until it's dismissed. A bar that mounts late, or comes back after `maxVisible` pushed its toast out, starts from the time already gone. `web.css` gives it a default look. A closing toast's bar stands still, and an exit no longer waits for an animation inside that was paused before it began, like a bar under the pointer.
- c4d8976: Toggle's `pressed` takes `"mixed"`, which shows it as partly pressed with `aria-pressed="mixed"` and `data-mixed`, like Bold over a selection that's partly bold. A press asks for `true`.
- 3eb5865: `createTransfer` takes `group`, the keys that move with the item picked up, so a selection moves between lists together, by drag and with the keyboard, as `group` does in `createReorder`. The group can start in several lists: it gathers into one block where the picked-up item is. The draft adds `keys`, every key moving, and `set`'s details add `moved`, each moved key with the list it came from, while `key`, `from`, `to` and `index` still name the picked-up item. A list takes the group only when `accepts` takes every item that would change lists, else it's skipped. Messages get `count`, and a group reads as "3 items". The dragged copy of a group gets `data-drag-count` and `--drag-count`.
- e8f7407: Add `onHighlight` to Trigger Menu and `index` to its items, as Select has, so a long list can be virtualized. `onHighlight` (`@highlight` in Vue, `(highlight)` in Angular, the `highlight` event for web components) reports the highlighted item and its index among the matching items, so the app can bring a row that isn't rendered into view. An item's `index` sets `aria-posinset` and `aria-setsize` from the whole list. A `<ui-trigger-menu-list>` drops the items it rendered from data once the page renders rows of its own, as `<ui-select-list>` does.
- d35771f: A TriggerMenu trigger takes `maxVisible`, which caps how many of its items show once filtered.

### Patch Changes

- 7f0ffe6: List a component in an agent's snapshot when its element has `display: contents` and something inside it shows.
- 4e83354: An agent step reports an action that answers `false` and changes nothing the same way for every action. A `set` to the value the component already holds passes with a result that says so, like `Volume (c2) is already 50, so nothing changed.`, in place of a bare `false`. Any other action that answers `false` and changes nothing, including a primitive's own, fails with `changed nothing`, where before only names like `increment` or `next` did. Actions that put a component in a state it's already in, like `open`, `pause` or `selectAll`, still pass. A primitive whose action means "nothing to do, and that's fine" can return text instead of `false`.
- 7c65998: An agent's `setChecked`, `setValue` or other set of a list refuses one item followed by another argument, like `setChecked("Bloom", false)`, instead of reading it as a list of that one item and dropping the rest.
- 9967c06: Agents name a closed menu that opens only from context areas by its content's label again, as they do a menu with a trigger, so a step can name it before it opens.
- 49a1ba0: Let an agent's step name a button in an open modal dialog when the page behind it has buttons with the same name, and list at most 30 components when a name fits more.
- 3afbcab: An agent's `setValue` takes an item's label on any list whose values are numbers, even one too long for its snapshot to list, and a step whose text is one item's value and another item's label chooses the value and says so in its `warning`.
- b8d3fbb: Let an agent's step name a popup's trigger by a label its tooltip shares, whether the tooltip is open or closed.
- 6f2d219: `agent.snapshot()` reads the page afresh every time, so it no longer throws when components unmount and mount again in the same task, like a test that mounts several pages in a row.
- 186f748: Leave an empty component, with no name, state or actions, like an unlabelled Scroll Area, out of an agent's `snapshot`, `query` and `act` results.
- 183f43b: A Menu's and a Command's `onAction`, their items' `onSelect` and a Tree's `onAction` now hear `source`, how the item was chosen, like `"agent"`, as a Button's `onClick` does.
- f736378: An agent step that presses a toggle in a group that holds one also checks the toggle it releases.
- 77a4cfe: Shorten the descriptions `agentTools` gives `act`, `query` and `snapshot` from 3,816 to 2,488 characters, keeping the step example.
- 664ebd9: The agent docs import `agentTools` from `@ui-sdk/core/agent` on a server, since `@ui-sdk/react/agent` is a client module in a route handler or Server Component.
- 92e72b4: The shared live regions that `announce` and toasts write to empty again seven seconds after a message, so a screen reader moving through the page no longer reads an old message, or a toast that has closed, as page content.
- e46ab9d: An arrow is no longer rendered while its popup shows as a sheet, in Popover, Select, Combobox and Autocomplete as in Menu. A sheet isn't placed against its trigger, so the arrow pointed at nothing.
- 387c19c: An `aria-label` you give a part now names it over a label reference the part made, like a Progress or Meter label, in every framework. On the server, a Progress or Meter named with `aria-label` no longer points `aria-labelledby` at a label that isn't there.
- 8c2b4eb: An author's `aria-roledescription` replaces a part's, so a Carousel and its slides can be described in another language.
- b9eb6c0: An author's `aria-valuetext` replaces a part's, so a ColorPicker area can read its values in another language.
- 0a109e9: `createAutoScroll` keeps scrolling the scroller a drag was last over while the pointer is past its edge, at full speed. `onScroll` now hears `scrolled`, how far each scroller it moved has gone since the drag began, and a new `inset` option moves a scroller's edge past content that covers it, like a sticky header.
- 37417f0: With `openOnFocus`, an Autocomplete's trigger opens the suggestions on its first press, while the field isn't focused yet. Before, the focus it moved to the field opened them and the same press closed them again.
- 3e5593a: End a drag as canceled when the window loses focus, like an alt-tab mid-drag, so a slider, splitter, scrollbar thumb, sorted item or Image Cropper pan no longer keeps following the pointer after a release the page never heard. It ends the way the browser taking the pointer does, so a Scroll Area or Resizable keeps where the drag left it.
- 72c07f8: Button keeps an explicit `role="link"` on an element without an `href`, like a disabled link, instead of making it a button.
- ca6308f: A range being picked in Calendar previews to the focused day again once the pointer leaves the days, in place of the last day it pointed at.
- 48223f6: A canceled open of a shared popup reports the payload it puts back through `onPayloadChange`, so content filled from it shows the right trigger's payload on the next open.
- 10687c4: A looping carousel with `align` set to `"center"` or `"end"` opens on its first page again, with the first slide lined up. Some slide widths, like 43% of the viewport, made it settle on the second page.
- a56d760: A trackpad or wheel swipe on a Carousel no longer stutters or jumps back in Safari: a wheel catches a running spring as a finger does, and the scroll rests once the wheel stops, not at Safari's early `scrollend`. A scroll picker waits for the wheel the same way before it settles on an option.
- a86570a: A parent checkbox's check-all now drops values no checkbox in the group holds, as uncheck-all already did, so the group's value matches what the form submits. Disabled checkboxes keep their state.
- 2477665: A parent checkbox no longer unchecks its group when the browser restores a form on Back or a reload. Each checkbox in the group restores its own state, and the parent follows them.
- 297061b: A Checkbox or a Switch keeps the `tabindex` you pass when it renders a native button, the way a Button does. It wrote `tabindex="0"` over yours, so a form that orders its fields with `tabindex` reached it out of order, and `tabindex="-1"` couldn't take it out of the tab order. Rendered as an element that takes no focus on its own, like a custom element, it still writes its own.
- cacf6a1: ColorPicker's `onValueCommit` runs once for a held arrow key on the area or a slider, when the key comes up or focus leaves the thumb, as Slider's does, where before it ran on every keydown, repeats included.
- 640cd8e: Combobox keeps its list filtered by the typed text while it animates out, instead of showing every item as it closes.
- 0129097: A Field no longer takes a control inside a Combobox's or Date Picker's popup as its own, or reads its validity, so a search input in a Combobox's content or a Time Input in a Date Picker keeps its own name, and the Field's label and description stay with the Field's own control. A Combobox's input stays the Field's control while a sheet holds it in its header.
- fc8889a: A single Combobox whose input sits in its popup keeps its selection when someone deletes the search, where before the selection cleared and stayed cleared after the popup closed.
- 6eb12cc: Make a combobox's trigger the Field's control when its input sits in the popup, so the Field's description and invalid state reach the trigger and its label names it, unless the trigger has an `aria-label` of its own. Pressing the label focuses the trigger without opening the popup.
- 238ee8c: A combobox with `itemToLabel` or `items` shows its value icon before the list first opens, on load and for a value set while it's closed.
- e134daa: In React, a controlled value that the page shows without rendering again, like a Command's highlighted `value`, no longer renders every part of the component when it changes. A Command with `value` and `onValueChange` ran every item's render function on each arrow key, where one with `defaultValue` ran none. Parts whose render functions read the value still render with it, as they do when it isn't controlled.
- 7a980e3: Leave Ctrl, Cmd or Alt with Enter in a Command's search to a shortcut that claims it, so an item's `ctrl+enter` shortcut or a page's runs instead of the highlighted command. With no such shortcut, it still runs the highlighted command.
- 855ceed: `confirm(payload, { signal })` withdraws a question when the signal aborts and resolves `false`.
- cc6b514: A context menu opened with Shift+F10 or the context menu key now reports `source: "keyboard"` in its open change, instead of a pointer source. Chromium fires that `contextmenu` as a mouse pointer event with no button pressed.
- 062acee: Render `data-ending-style` with the state that starts an exit, so in React a controlled checkbox or radio indicator, tabs panel, popup (Popover, Dialog, Menu, Select and every other overlay, with its backdrop) or Navigation Menu content and viewport starts its exit transition with the exit's timing even when something reads layout in the same commit.
- 972c2e0: A controlled Input, Textarea or PasswordInput takes `defaultValue` with `value` without a development warning. A form reset asks for that default with reason `"reset"`, as a controlled Checkbox already does with `defaultChecked`.
- c371087: A textarea with `autoResize`, a modal's scroll lock and a sheet no longer throw when a `CSS` global has no `supports()`, as in jsdom with jest-dom.
- 7a875ae: With nothing selected, a Date Picker opens on today's month within its current `min` and `max`, so after either moves it opens on a month with a date to pick and focuses it.
- 54a359d: A Date Picker that holds a date people can't pick, before `min`, after `max` or unavailable, marks its input invalid with `aria-invalid` and `data-invalid`, and its form won't submit until the date changes. This covers a default or controlled value, and a selected date that `min`, `max` or `unavailable` moved past. A read-only picker still skips validation, like a read-only input.
- b78dc29: A press on a dialog's backdrop that closes a menu, or a modal popover, open inside the dialog closes only that popup, and the dialog stays open. The menu takes that press, as it does any outside press, but the dialog closed on it too. A popup that lets presses through, like a popover that isn't modal, still closes with the dialog.
- b4ac8b9: A form with `method="dialog"` whose `submit` event a handler prevents leaves its dialog or popover open, like a native `<dialog>`. Before, it closed even when React's `onSubmit` or a native listener called `preventDefault()`. A submit a handler only stops still closes it.
- e3570ae: Stop Safari from showing a focus ring on a Collapsible, Accordion or Navigation Menu trigger pressed with a pointer.
- 0eb1aad: A resting drawer whose own width or height transitions now follows its new size frame by frame, so it stays on the edge it's attached to. Content that grows at once still slides the drawer to its new size.
- efdd0ce: With reduced motion, a drawer on the scroll-snap driver, the default on touch screens, fades in and out where it rests instead of sliding, and a pointer-driven drawer fades out where it rests instead of leaving the screen first.
- 56be361: Smaller bundles for pages with a Drawer. The sheet that moves a drawer now loads once a drawer is made, apart from the page's own code, so a page with a Drawer loads about 12 kB less gzip up front. A drawer opened before that code arrives slides in as soon as it has.
- 5afb362: A tap on a drawer while it's still opening no longer closes it with the `swipe` reason. A tap that catches the moving drawer lets it go on to where it was heading, and under reduced motion, where the drawer fades in place, a tap on a button in it clicks the button.
- f3ba865: An empty toast region no longer leaves and re-enters the top layer every time a popup opens. It goes back above popups when a toast arrives.
- 7f5637b: Opening a menu or a list with many checked items, or checking a parent checkbox, no longer forces a style recalculation per item: parts that start an enter animation together read their transitions once, after the last of them.
- 2634967: Send Escape to the non-modal dialog that holds focus when a later one is open, instead of only to the one opened last.
- 40a6e13: A closing toast, popup or any part that animates out no longer waits for a paused animation inside it, like a countdown bar paused while the pointer is on a toast. It leaves once its own exit finishes, or right away when it has none.
- bbe59fb: A closing popup, or any part that animates out, now waits only for the animations its exit starts. A long animation already running inside, like a progress bar, no longer keeps it in the page until that animation ends.
- 57c49f9: A control inside a `Field` with an `aria-label` of its own is now named by it, from the server's HTML on, instead of by the field's label.

  In React, Vue and Solid, `useFieldControl().props()` gives way to the control's own `aria-label` when it isn't blank, and leaves the field's label off it.

- a4e55d9: A field control rendered as another control, like `NumberInputControl` with `render={<Input />}`, lists each of the field's descriptions and errors once in `aria-describedby`.
- fbb120f: A field's error that was already showing isn't announced again when React binds the field again, like StrictMode's second mount in development or `<Activity>` and Suspense showing the field again; a new error is still announced.
- 33332d4: A Toggle or a ToggleGroup in a Field is its control, like a Checkbox or a RadioGroup: the label names it, its description describes it, and pressing the label presses the toggle or focuses the group's first toggle.
- f3ca99f: Leave a paste into a text field to the field when the clipboard holds text and HTML beside a file, like spreadsheet cells copied with a picture of them, instead of attaching the picture.
- b09bde7: A popup the app closes through `open` uses the `finalFocus` its content gets in the same change, in Vue and Angular too.
- 8b9d90a: A focused Tree row or Calendar day whose element unbinds and binds again, like a row React's StrictMode mounts twice or a row whose `value` changes, keeps focus and the tab stop instead of losing them to another row.
- b516330: A Field no longer takes a hidden textarea or select that only submits a value, like a Combobox's with its input in the popup, for the control its label names.
- 9cf1ceb: `layer.css` hides the native inputs of checkboxes, radios, switches, selects, sliders, OTP inputs and other form parts before the page hydrates, so a Content Security Policy that drops their inline `style` attribute no longer shows them.
- 95cc074: The hidden form input of a Select, Combobox, Listbox, Checkbox, Checkbox group, Radio group, Switch, File input or Token input, Token input's hidden token labels and `web.css`'s `[data-slot="visually-hidden"]` rule sit at the start of their containing block, in either direction or writing mode, so they no longer lengthen a scroller around an unpositioned scroll area they're in. An invalid input goes back next to its control until its value changes, so the browser's validation message still points at it.
- 63621ef: `createHistory`'s `seek` and `undoSource` now report the source they're called with, like a person's Undo press wrapped in `withSource`, or `"programmatic"` from code, instead of `"agent"`.
- 956a58b: `createHistory` puts keys back newest first when `seek` goes back and in `undoSource`, so a control inside a tab goes back before the tab does. Before, seeking back over an agent step that opened a tab and changed a control on it closed the tab first, and putting the control back opened the tab again.
- d59b98e: `createHistory` leaves out the tabs and sections an agent's step opens and closes again while it looks for its component. Only the tab or section the step selects gets an entry, so stepping back no longer walks through tabs the agent only looked behind.
- 44839f9: A tooltip or hover card that becomes `disabled` while the pointer has it open now closes when the pointer leaves, instead of staying open until another one opens.
- c615d15: Choose a Menu or Select item when a press dragged from the trigger is released on it inside an iframe, hear a Trigger Menu's keys in an editor inside an iframe, and run the `shortcut` of a trigger inside an iframe.
- 65e2053: A page with many tab lists no longer lays out once per list as they mount: indicators that measure in the same task read all their boxes before any writes.
- 972e33b: An input group looks for its field again a microtask later only when it found none as it bound.
- 09196a7: An input whose own props read its InputGroup's state, like a class from `filled`, can be typed in and emptied again. The group heard each keystroke before the input did, and a framework rendering in between, like Vue, wrote the input's old value back.
- 1a84633: Set `data-keyboard` on a Drawer, a Dialog and a Toast region whenever the on-screen keyboard is open, also when iOS pans the page to a field focused from code and the keyboard covers none of it, from the same measurement as `bindViewport`, which no longer takes a desktop window made shorter for a keyboard.
- d75b312: Name a Combobox, Autocomplete or Command list after its input's current name, so a list inside a Field without a label no longer points at a label that isn't in the page.
- 3b12e0f: Scroll the highlighted item of a Command, Autocomplete, Combobox, Select search or Listbox into view where the filtered list shows it, so a new search no longer leaves its first match out of view.
- 6dc4e60: Suggestions without a `label` that match the text already in an autocomplete now show the first time it opens under React's StrictMode, where they could all be hidden before, most often in a sheet.
- 2b8c107: A tap on an Autocomplete's or a Combobox's item chooses it in browsers that blur the field before the tap's click, like some iOS in-app webviews. The field's focus loss now waits for a touch press in the list to end. A press that turns into a scroll, or never ends, still closes the list once it's over, and mouse presses are unchanged.
- 1f46b51: A `createListbox` option highlighted by the pointer no longer scrolls the list, so a partly hidden option stays put on hover and the wheel scrolls freely with the pointer over the list. The keys and typing still scroll the highlighted option into view.
- f7d6fed: Command, Combobox, Select and Autocomplete ask for more results again after the search text changes, even when the new first page has as many items as the list had when it last asked.
- 16bca20: Let Escape close a menu whose controlled submenu stays open: Escape asks the submenu once, and the next one closes the menu.
- 070b33b: Enter and Space on a menu item, checkbox item or radio item now click it, as a pointer does, so the item's own click handler runs for keys too and calling `event.preventDefault()` in it skips the item's action.
- 872a0bb: Switch a Menu, Menubar or Navigation Menu to the item or trigger under a pointer that stops on its way to an open submenu or panel after 100ms instead of 300ms.
- fff7a4b: A modal now makes a region with `aria-live="off"` inert with the rest of the page, whatever its role, so a Slider's value goes inert too. A Calendar's heading goes inert as well, like a Carousel's slides.
- 4f7198c: A modal no longer turns a scroll area, tabs panel or carousel behind it into a Tab stop. A live region inside one keeps it out of the inert page, and once the rest of its content went inert, it took `tabindex="0"`. Content a modal made inert now still counts as focusable, and the element leaves the tab order until the modal closes.
- f06c87f: On iPhone and iPad, a modal inside a shadow root scrolls by touch again, and a tap that wobbles on one of its buttons clicks that button. The scroll guard read the shadow host as the touched element, so it stopped every drag in the modal.
- 11cb314: Navigation Menu's indicator moves to the link that becomes `current` after the first render, like after a client-side route change, instead of staying on the first current link.
- 415dd0d: A Navigation Menu's viewport opens at its content's size in Vue, Svelte, Solid and Angular, instead of easing to it from a size measured before the parts inside the content, like a link's icon, had bound.
- 8988c2b: A dialog or drawer without a trigger, opened with `open` or a controller from inside another, now joins its stack like one opened from a trigger: it reports `nested` and `data-nested`, the one beneath reports `nestedOpen` and `data-nested-open`, and `--drawer-stack` counts it. In React, that holds for a drawer whose parent renders into a `container` too.
- 0bb3e62: A nested dialog without a trigger that opens with its parent now lands above it when either one renders into a `container`, with focus inside it, and Escape closes it first.
- 93e2f06: A nested popup without a trigger, like a popover opened with `open` from a button inside another, now counts as inside the popup around it when either one renders into a `container`, so moving focus into it or pressing inside it keeps its parent open. The `container` docs now say what nested popups do: they render into the same container, unless they set their own.
- c0b36d0: In `web.css`, a Number Input without step buttons now fills its group and aligns its text to the start, like a year or an amount field, instead of staying a 4rem centered stepper field.
- cd5be03: A controlled Number Input fires `onValueCommit` when a key, a screen reader or a tap presses its increment or decrement button, not only when a mouse does.
- 64223f1: Smaller bundles. Optional parts of tabs, tooltip, select and combobox, like a tab indicator, a tooltip arrow or a select's clear button, ship only when a page renders them. Solid no longer bundles the signals store, and production builds drop development-only diagnostics.
- 8b5134c: An OTP input hides the browser's selection and autofill colors over its slots in Vue too. The input was set up before it was in the page, so the styles that hide them were never added, and pressing a slot showed the browser's selection highlight over it.
- 1ae3475: Hide a kept-mounted Collapsible, Accordion or Tree panel that closes in the same task it opened in, like a double click or "Expand all" then "Collapse all", so its content leaves the Tab order and the accessibility tree.
- 31ae32e: Keep a closing Collapsible, Accordion or Tree panel visible again while a Svelte outro plays on it, instead of hiding it as its exit ends.
- 83aa865: A component around a primitive's root can give every part its attributes, like the classes of a theme, without a component around each part. It takes the primitive and a function of a part's slot and the attributes it was given: `providePartAttributes` in Vue and Svelte, `PartAttributesProvider` in React and Solid, `providePartAttributes` in a component's `providers` in Angular, and `providePartAttributes(element, primitive, fn)` for web components. In Angular and for web components a part's own attributes are on its element, so the function gets none and what it returns joins them. It's experimental.
- 7c69b08: When a popup opens and a field in its content focuses as it mounts, like with React's `autoFocus`, the page and the boxes around its trigger or container no longer scroll.
- 7238bd2: Popup content whose class sets `display` no longer shows again for a frame when its exit animation ends, before it's hidden.
- aff9e54: A popup whose height is capped by `--available-height`, like the default styles' `max-height: var(--available-height)`, flips to the other side when its content grows past the room it has, as it would if it opened with that content, instead of staying where it was and scrolling. The same goes for a popup on the left or right capped by `--available-width`.
- fd7c17e: Inside a shadow root, open a tooltip or hover card on keyboard focus, keep a hovered popup open while focus is in it, and keep an arrow-key group's focus when its focused item renders again.
- 318b39b: An open Dialog, Drawer, Popover, Menu, Trigger Menu, Select, Combobox, Autocomplete, Date Picker, Hover Card or Navigation Menu keeps focus when the focused element inside it leaves the page, or is disabled, hidden or made inert, like a button that removes itself. The popup's content takes focus instead of the page. `keepFocus` now also counts focus on a hidden element, or under an inert shadow host, as lost.
- ae79760: Android's back gesture closes an open Select, Menu, Popover, Combobox, Autocomplete or Date Picker, as a popover or a sheet, with the reason `back`, as their docs say. Before, Back left the page with the popup still open. With `dismissible` false, the popup stays open, `onDismissAttempt` hears `back`, and the popup, like Dialog, keeps holding Back while the page has a user activation to spend; without one, the next Back leaves the page. When popups are nested, like a submenu over its menu, Back closes only the top one, even when the browser asks the ones beneath to close at the same time.
- 0ed57e9: Enter and exit animations, panels and toasts no longer throw in a DOM without `getAnimations`, like jsdom.
- f1f2358: A button-like part bound to an element other than a `<button>`, an `<input>` or a custom element, like a link, no longer keeps `type="button"`, in every framework. In React, an element passed to `render`, like `<Button render={<a href="/docs" />}>`, has none from the server on; a `render` function or a component keeps it until the part binds.
- c1f1e6f: An item picked up with the keyboard in `createReorder`, `createTransfer` or `createTreeReorder` goes back to its place when focus moves outside it, as Tab already did. A click on another control, or focus moved from code, left it picked up, with the list showing the unfinished order, and no other item could be dragged until it was dropped. An item picked up with `grab()` from your own controls keeps the move however focus moves.
- 00917af: `createReorder` now hands `disabled(item)` the props of the item's newest render, as `createRovingFocus` does, so an item enabled after it binds can be picked up.
- 0c21379: A mouse click in a resizable handle's hit area but beside the handle, like on a 1px line, clicks the handle, as a click on it does. Before, the click was swallowed, so the handle's `onClick` never ran. What's under the press still gets no click, and a drag still clicks nothing.
- 7e9d0d3: `createResize`'s `keydown` takes Home and End on an edge handle, to the box's smallest and largest size, and Page Up and Page Down, to move the edge by `largeStep`, as a slider does.
- 7141532: A scroll picker lands on a value set from code even when the browser drops its smooth scroll there, as WebKit does while a Drawer opens, instead of leaving the old option centered and selecting the ones it passes later.
- 2d80edd: A Segmented Control inside a Toolbar joins the toolbar's single tab stop like a Toggle Group, and a disabled toolbar or toolbar group disables it. Breaking: inside a toolbar, arrow keys now only move focus and no longer check the next item, and Enter checks the focused item instead of submitting the form. Check items there with Space, Enter or a press, or move the control out of the toolbar to keep the radio group keys.
- 39a8b84: Keep a dropped item where it was dropped while a controlled owner saves and passes the new value back later, for up to a second, instead of showing the old order in between, and keep a second drop's order on screen while the first drop's value arrives. To refuse a move at once, call `details.cancel()`.
- a160e08: Text inputs, textareas, password inputs, fields, radio groups, OTP inputs, autocompletes, date pickers and carousels share one document listener per event type instead of adding their own as they mount, so a page with many of them no longer mounts and unmounts in quadratic time. 2,000 inputs mount in 27 ms instead of 45.
- f035f76: An animated sheet rises on an iPhone again instead of showing nothing for a second and appearing at rest: its open now waits paused for its first frame, since WebKit kept drawing from the start time it was first given.
- ebf289e: Keep a scroll-snap sheet open when a scroll no finger or wheel drove, like `scrollIntoView({ block: "end" })` on one of its items, moves it off the screen: it springs back to where it rested.
- 267ec0f: A punctuation shortcut held with Option or Shift, like `"alt+,"` on a Mac or `"shift+."`, now matches by physical key when the layout types another character.
- 6872287: The ui-sdk skill explains that Next.js rewrites `light-dark()`, including web.css's colors, so a theme switch sets `color-scheme` from a stylesheet rule on `<html>`, not a `style` attribute or a meta tag.
- 59d2e3f: Escape during a Slider drag puts the value back where the drag started and commits nothing, and the key goes no further, so a dialog around it stays open.
- 4e2314f: `move()` on `createReorder`, `createTransfer` and `createTreeReorder`, called from a control inside the item like a Move up button, keeps focus on that control when the framework moves the item's element, as a keyboard drop does.
- 240df49: In web components and Angular, a part's first render takes off the other half of an open or checked state from server HTML, like `data-checked` on a segmented control item that a value set as the control upgrades unchecks, so an element never shows both `data-checked` and `data-unchecked`, or both `data-open` and `data-closed`. Letting go of the element puts it back.
- 71786c7: A `<meta property="csp-nonce">` written after the first ui-sdk style, like by a provider that mounts late, now gives its nonce to every ui-sdk style from then on, including one written before it, which is replaced.
- 34f9f87: Stop a controlled option that `sync` copies into a plain object or array from looping until the stack overflows, when a store listener reads it and writes state.
- 664a821: Smaller Textarea bundles: a textarea follows `autoResize` through its own store, about 0.4 to 0.6 kB gzip less.
- 91532d5: Toasts now stay above other persistent layers, like a floating window an app binds with `bindPersistentLayer` after the toast region. The region goes back on top when such a layer is shown, and after the others when a popup opens.
- c01fbea: Announce each token in a value a Token Input's `insert` adds, as it does for a single token.
- ce1138f: Keep what an input method commits right after a token. Composing there in Chromium lost the committed text and left its first character.
- 1b874ab: A Token Input's first markup no longer gives each token's hidden label a `style` attribute, so a page rendered in the browser under a strict `style-src` without `style-src-attr 'unsafe-inline'` sees no violation. The label comes with the tokens the editor renders once it binds.
- e33b011: Token Input: the docs for `insert()` and `replace()` now say a lone token gets a space after it unless whitespace follows, with the caret after that space.
- 551c8f6: A `<ui-toolbar-button>` that wraps a `<ui-toggle>` keeps the toolbar's tab stop when it comes first, also when the elements are defined before the markup is added.
- 03a8e66: Show a tooltip or hover card again when the pointer leaves a nested trigger for its own trigger, and in web components, a tooltip or hover card trigger no longer takes the button of a tooltip, hover card or popover nested inside it.
- 79f9637: Smaller bundles for Tooltip, Combobox, Autocomplete and Command: they no longer ship the accessible-name algorithm, about 0.7 kB gzip less each in every framework.
- 78c7463: A Tree group that leaves the page during its exit no longer comes back with its collapsed branch.
- 1c7a88f: With `maxDepth`, `createTreeReorder` no longer moves a block where it would take the row below as its child. Up and Down step past those places, and `move()` returns false.
- 71f0d11: When the owner's rows change while a row is held, `createTreeReorder` keeps it under the same parent, after the same sibling, wherever the owner moved them. Before, it followed the row after it and could land under another parent.
- e34eb88: Keep the keys `createTreeReorder` swallows while a row is picked up from reaching the page's shortcuts.
- a804a0a: A Trigger Menu's `choose(value)` chooses an item of the open menu the way Enter does, so an agent can pick one, and `insert()` focuses a field with no caret first instead of doing nothing. Choosing or pressing an argument's suggestion takes that suggestion, not the highlighted one.
- e0a85be: Escape closes an open trigger menu even when its editor prevents the key, like a ProseMirror or Tiptap editor does. The menu takes the key before the editor hears it, and a dialog around the editor stays open.
- c58c9d0: Hold an editor's Ctrl+Enter or Cmd+Enter submit while its trigger menu is open, as Enter already did.
- a5c05af: A Trigger Menu follows a change to its `status` option at once. When `status` goes back to `"idle"` with nothing matching, the menu closes, or shows its empty part, without waiting for the next edit, and the status and empty parts read the new status.
- 0bd6b25: After a jump, like a dragged scrollbar, `scrollTo` or a restored scroll position, `createVirtualizer` leaves the scroller where the jump put it as the rows there are measured for the first time. Before, every row above the fold that measured taller than its estimate pushed `scrollTop` further down.
- 527002e: `createVirtualizer` records a row's new size in the animation frame after its `ResizeObserver` reports it, instead of inside the observer's callback, which is what WebKit reported as a ResizeObserver loop for a measured list that filters, opens or closes.
- 3ba4614: Dialog and Alert Dialog content, a Drawer's viewport, a sheet's viewport and the toast region write `--visual-viewport-width` and `--visual-viewport-top`, as their docs list, beside `--visual-viewport-height` and `--keyboard-inset`. Before, they wrote only those two.
- 784a526: `web.css` focus outlines reach 3:1 against the page in light and dark. A highlighted item in a menu, select, combobox, autocomplete, listbox or command list now gets an outline beside its faint fill when it's reached from the keyboard, while pointer hover keeps the fill alone: menus, trigger menus, commands and listboxes now write `data-modality` like selects and comboboxes do, and `menuPreset`, `selectPreset`, `comboboxPreset` and `triggerMenuPreset` write it on the content of a popup made with `createPopup`. Select All and Create options get the item styles, and the current navigation menu link and a calendar range's middle days get a mark of their own.

## 0.1.0-beta.24

### Minor Changes

- 29dd15f: Add `weekdayFormat="two-letter"` to Calendar and Date Picker, for weekday headers like Su and Mo. Where two letters would repeat in a locale, it shows the short names. `weekdayNames()` takes `"two-letter"` too.
- 2433a83: Carousel's root state adds `canPrevious` and `canNext`, and its controller adds `subscribe(listener)`, which calls `listener` whenever the carousel changes and when one attaches or leaves, so the page and whether there's a page either way can show outside the carousel.
- 31b4371: Add `@ui-sdk/core/layer.css`. Import it first in the app's global stylesheet: it declares the `ui-sdk` cascade layer before every other layer, so app styles and utilities win over ui-sdk's, and it ships the rules server-rendered markup needs before hydration, like keeping closed content with `hidden` hidden when a class sets `display`.
- ff41230: Accept `"inline-start"` and `"inline-end"` as a popup's `side`, and as a Drawer's, the same as `"start"` and `"end"`, so CSS logical values work as written.
- e5c01c9: Add `SelectScrollUpArrow` and `SelectScrollDownArrow` (`uiSelectScrollUpArrow` and `uiSelectScrollDownArrow` in Angular, `<ui-select-scroll-up-arrow>` and `<ui-select-scroll-down-arrow>` for web components). Resting the pointer on one scrolls the list that way, and each hides while the list can't scroll further.
- 2276079: Add `thumbAlignment` to Slider. `"edge"` keeps each thumb inside the track: at the minimum its start edge meets the track's start, at the maximum its end edge meets the track's end. It's positioned in CSS with nothing measured, so server markup is right before hydration, and a press still lands the thumb's center under the pointer.

### Patch Changes

- b2711e7: Keep a closed popup shut to an agent when a person can't open it: every trigger it has is disabled, or it's a disabled tooltip or hover card.
- 0e2ca5b: Refuse an agent's `setValue` that releases a disabled toggle or checkbox, or empties a toggle group with `deselectable={false}`, which a person can't do. Inside `data-agent-secret`, an agent's answer no longer depends on what a toggle or checkbox group holds: it can't choose a disabled item, on or not, and `setValue` on a group with a disabled item is refused, so it changes items one at a time.
- 7aefd18: Keep an agent's `setLayout`, `collapse` and `expand` on a resizable from moving a disabled handle, which a person can't drag. The app's own calls still move it.
- efc9b6b: Inside `data-agent-secret`, a checkbox group whose items are disabled only on their elements now refuses an agent's `setValue` too, as a toggle group does.
- a91eb90: Leave the text of a `data-agent-secret` region out of the names agents read when an element outside it points in with `aria-labelledby`.
- a14cbce: Fail an agent's `setExpanded` on a Tree or Waterfall that names an item with no children, the way `expand` already does, rather than holding it as expanded.
- 02a1369: Fail an agent's `setValue` on a component that holds one number, like a single slider, when it's given an object, a flag or a list, rather than passing it on.
- 78a66e3: Run a toggle's own `onPressedChange` before an agent's `setValue` or `toggle` on its group changes it, so `details.cancel()` stops the agent as it stops a person's press.
- 0118f40: Refuse an agent's `setOpen` and `insert` on a trigger menu whose field is read-only or disabled, which a person can't type in. An agent's `setValue` and `clear` on an Input, Textarea or Password Input also leave it alone when its element is read-only through `render` or a ref.
- b649bca: A dialog, alert dialog or drawer backdrop covers the page without web.css, so one given only a color shows when the popup opens.
- add5b6a: Keep a looping carousel on its slide when it resizes, and stop a resize with reduced motion from overflowing the stack.
- a63e8f3: A carousel leaves out a hidden slide: its pages, the slides' "n of N" labels and which slides are active and in view now count only the slides that show.
- 26ef55a: Refuse a carousel page that isn't a whole number, like 2.5, in `setPage` and an agent's `setPage`, rather than taking it as the page.
- e1009a7: A Collapsible or Accordion panel that closes in the same update that adds content to it folds from its new height.
- c6d8fea: A Command's search field points `aria-controls` at its list only while the list is in the page.
- 4356e0d: Development builds no longer warn when a form control gets a controlled `checked` or `value` together with its default, the value a form reset returns to.
- cfd026e: The development warning for a Dialog or Drawer rendered inside a form now says what happens: its fields belong to that form, and Enter in one can submit it.
- a96bc5e: Export `SelectSharedOptions`, `ComboboxSharedOptions` and `ListboxSharedOptions`, the options that don't depend on `multiple`, for a wrapper component's props. An interface can't extend `SelectOptions`, a union over `multiple`, and Vue's `defineProps` can't resolve it.
- 87c5cf1: A slot prop of kind `"key"` keys its part on a primitive whose api has no `internal.keyOf`: a string keys it as is, and an object by its `value` or `id`.
- b0c2c58: Add `matchesSheet()`, which tells whether `presentation="auto"` shows a sheet now, so a Drawer can switch its side at the same point.
- e23306f: Menu content given its own `aria-label` is named by it, instead of by the trigger that opened it.
- 9927d10: Add `snap` and `onDraftChange` to `createMove` and `createResize`, so a drag can line up with what's near it and something outside can follow it, and `surfacePointerdown` to `createResize`, which draws a new box from a press on empty space.
- 24a5262: Date Input and Date Picker read a year written in its era, like Japanese "令和8年10月16日" or "R8/10/16", Taiwanese "民國115/10/16" and Buddhist "2569 BE", and a month a short date writes in letters, like Hawaiian "5/i/26".
- 4a222ce: A Scroll Area viewport that doesn't scroll leaves the tab order, so Chromium no longer makes one that overflows by under a pixel a Tab stop.
- dc96653: A shortcut can list several keys for one action, like `"mod+shift+z mod+y"`, and `allowInInput: false` now keeps it out of text fields whatever its keys. Leave `allowInInput` out, or pass `"modifier"`, to run only shortcuts with Command, Control or Option there.
- d8eb28a: In Solid, a toggle or checkbox in a controlled group now settles in the flush where the group's `value` changes, so one whose props read the same signal no longer runs twice for one press.
- d6535c8: Keep a Token Input's caret where the edit left it when an owner cancels the change and writes the same value back.
- eb1a0ac: Open a trigger menu from a field inside a shadow root. The text field adapter now reads focus through shadow roots.
- 8982b2b: `createViewport` pans from anywhere with `bindPan`, on the middle button or while Space is held, takes a `padding` per side in `fit` and `reveal`, and a press that pans no longer clicks what it ends on.

## 0.1.0-beta.23

### Patch Changes

- 51bada0: `web.css` keeps the text of a focused Date Input or Time Input segment readable on a page that sets its own `::selection` color. Before, the selected text took the page's color, which could match the segment's fill.

## 0.1.0-beta.22

### Patch Changes

- 83e116e: Leave `data-agent-secret` text out of the names agents read, inside a label, a legend or an element that names a control.
- 0227ad1: Open a popup whose content waited hidden in the page, like a Solid Select's list, with fewer style and layout passes, and name an element from a plain-text label without reading styles.

## 0.1.0-beta.21

### Patch Changes

- 60c2384: An agent's step fails when the app cancels the change it makes, for every action, like a crop, a value with tokens, a rotate, a collapse, an expand or an accordion's open. Before, only a set of a plain value or a move like `increment` failed.
- 9827083: A CheckboxGroup's `items` list only the checkboxes an agent could reach on their own. One hidden with `hidden`, `aria-hidden`, CSS or `inert` is left out, so its label stays off the snapshot and `setValue` can't check it.
- c29512e: An agent's snapshot reads an empty field's placeholder from the input a person types in, not from a hidden form field, so a Svelte combobox lists it like the other frameworks.
- 1c5bbbf: An agent's `expand` or `collapse` with nowhere to go fails the step: a Tree or Waterfall item with no children, a Resizable panel that can't collapse or isn't there, or a list in place of one item. One already expanded or collapsed still passes. A Tree's `expand` of an item with no children now returns `false` and leaves `expanded` as it is.
- 1c51135: An agent's `expect` checks a reading nothing sets, like a Progress or Meter value, against the value the snapshot shows. Before, it read `null`.
- a3bc191: The agent's snapshot no longer throws when a component's element has a `labels` property that isn't the DOM's list of labels, like a web component with an option named `labels`. Naming reads `labels` only when it is that list.
- 2c51e5d: An agent's set of a list other than a value, like a tree's `setChecked` or a command's `setPages`, takes one value as a list of one and refuses anything else that isn't a list, as `setValue` does. Before, the method got `true` or a number as is, and a controlled component's next render threw.
- 3fe7192: An agent's `press` on a menu item now waits for the item's `onSelect` or `onAction` Promise, fails the step when it rejects, and reports it as still running after 15 seconds, like a press on a Button.
- 9945702: An agent's snapshot lists components in the page's order in every framework, so a component nested in another comes after it, and a step that looks behind closed sections opens them in that order too.
- 12af339: An agent names a web primitive with a `content` part but no trigger, like a stepper or a wizard, by its own named part again, not by the content that shows.
- cc2582e: An agent reads a labelled `<section>`, and a `<fieldset>` named by its `<legend>`, as the section its components are in, so a step like "Account > Delete" picks between two buttons of one name. A fieldset's legend now names it for agents too.
- df2999f: A popup that several rows open, like one delete dialog with a trigger in each row, is on the row it opened from while it's open, and on no row while it's closed, so a step that names a row never reaches the dialog another row opened.
- 982d9c9: An agent's `setValue` on a list of choices that holds one value, like a RadioGroup or a SegmentedControl, refuses a list and empty text. Before, the group stored either one and no option stayed checked.
- 1455dbc: An agent's `setValue` on an Input, a Textarea or a PasswordInput takes only text, and no more than the field's `maxLength`, like a person typing. A number is still stored as text. Before, `onValueChange` got `null`, objects, lists and `true` as they were.
- abed07b: An agent's `setExpanded` or `setChecked` on a Tree or Waterfall takes an item's label, and refuses a name its items don't have when they come from `items`.
- 8f985e9: An agent names a Tree that shows one item by its own accessible name, not by that item's label. Before, a tree whose only branch was collapsed was listed by the branch's text, and a step naming the tree failed.
- 433b764: A radio group or checkbox group inside a `FieldSet` takes its name from the legend when nothing else names it, as the Field docs say. A group's own `aria-label` or `aria-labelledby` still wins.
- 21919d1: `formatShortcut` on Apple platforms writes modifiers in the order Control, Option, Shift, Command, whatever order the shortcut lists them, so `mod+shift+o` shows ⇧⌘O.
- 021d538: A form control bound while it is still in a template, like one Solid renders under a pending `<Loading>`, now follows a reset of its form once it is in the page, and its cleanup removes the listener from the document it was added to.
- 3ebc9b8: Control+Home and Control+End in `createGridFocus` go to the grid's first and last cell even when the first or last row isn't full, like a year grid whose last row holds one year.
- 919ea82: Image Cropper's `setCrop` throws before anything changes when the crop lacks a number for x, y, width or height, like an agent's partial crop. Before, every edge became NaN.
- 35162ea: A search with no match in Command, Combobox, Autocomplete or a searchable Select is read once, by its empty part, instead of also hearing "No results" from the shared announcer.
- 0c63e51: A modal no longer clears an `inert` the page sets on an element while the modal is open. The element keeps it after the modal closes.
- 1b9191a: Navigation Menu's `setValue` returns false and opens nothing for an item that holds only a link, or a value no item has. Before, the menu read as open with no panel showing. An agent's snapshot lists only the items that open a panel, so a press on a link's text no longer opens its item and reports success.
- 0f7dffc: `elementOf` finds a web trigger menu's input again when its triggers carry the items, instead of a part of its closed popup.
- 708ac1d: Nested popups that mount open in the same commit no longer show again for every popup around them. Ten levels showed 1,023 times and froze the page for seconds; they now show 55 times, still stacked outer to inner.
- 6c7715a: Rating's `setValue` returns false and changes nothing for a score no star has, like 4.5 with whole stars, a negative score, or one past `max`. Before, it stored the score, no star was checked, and the form submitted none.
- 437655d: A Select with `items` now hides the `SelectItem` parts you render yourself that don't match its search field, as it does without `items`.
- 6d432b0: A searchable Select highlights the first match again when its results change after typing, like results from a server, so Enter chooses it. A highlight moved with the arrow keys stays while its item is still listed.
- 926c640: A ToggleGroup's `toggle` presses no value that none of its toggles has, and its `setValue` keeps each value once. Before, `toggle("nope")` stored `["nope"]` and left nothing pressed, even with `deselectable={false}`.
- 01f5485: Token Input's `setValue` and `insert` throw before anything changes when they get something other than text and tokens with a type, a value and a label, like an agent's token with no label. Before, a controlled input took the value and its next render threw.
- 7157307: Writing a Token Input the value it already holds no longer moves the caret to the end.
- 87353ee: A tree's `current` item written as parts now expands its ancestors once it renders, such as inside a collapsed branch with `keepMounted`.
- 1991657: Measuring a row in `createVirtualizer` moves only the rows after it, so it no longer reads every row's key and estimate again. A measurement in a long list costs far less.
- 2291c8c: An agent's step on a Waterfall refuses a span it doesn't have, like `setValue("nope")`, a list or an object, or `expand("nope")`, and changes nothing. Before, `setValue` stored the value and the selected span lost its selection.
- b74a47e: An image taken out of the page keeps the `src` a component wrote on it, so Chrome can collect a removed Image Cropper.

## 0.1.0-beta.20

### Patch Changes

- 362a853: An agent sees a CheckboxGroup's checkboxes as its `items`, and its `setValue` takes a checkbox's label or value. A value none of the checkboxes has fails the step.
- 76b19dd: The agent names a closed web popup that several triggers share by its content's `aria-label`, as it does in React.
- 51a6a79: A field's `errors` in `agent.snapshot()` hold the error messages, not the ids of its error parts. A secret field's errors still read `"[redacted]"`.
- 89c6267: An agent step after a change its parent takes late, like a controlled dialog that opens after a request, waits for the page to render that change. A step on the page behind the modal it opened now fails as it should.
- 8c5d8cf: An autocomplete or combobox open as a sheet keeps its field's name in the agent snapshot.
- 820783e: An agent's `setValue` on a range Slider takes one number for each thumb. Text, or a list of another length, fails the step and leaves the thumbs where they were.
- 1eb139e: An agent step that changed nothing fails, so a save after it doesn't run. A `clear`, `open` or `close` the app cancels fails like a canceled `set`: `clear on Note (c1) didn't take: it is still "Draft".` An action that moves a component from where it is, like `increment` at the max or `next` on the last page, fails with `changed nothing` and what the component holds. A `clear` of an empty field or a `close` of a closed popup still passes.
- cdc84c2: The agent snapshot leaves out a checkbox's or switch's value when it's the default "on".
- ff7a63a: Popup content with an `aria-label` of its own, like `<PopoverContent aria-label="Add a deliverable">`, is now named by it instead of its trigger.
- 091efbe: A checkbox taken out of its group no longer throws when the group's value changes before the checkbox unbinds, as a web component does a microtask after removal.
- d74caee: Dialog, Alert Dialog and Drawer content keeps its Tab trap and handles Escape first when `render` gives it its own `data-slot`.
- 139307b: Escape with focus outside an open non-modal Dialog now stays the page's: the dialog stays open and the key event is no longer marked handled.
- 39d9924: A controlled drawer dragged to another snap point settles there once `snapPoint` follows `onSnapPointChange`, instead of staying where the drag started.
- 9dca5e2: A modal dialog closed with Escape, a close button or `open={false}` no longer blocks presses on the page while it animates out. Only a dialog that a press on its backdrop closed keeps catching presses there, so a double click's second press can't land on the page.
- 9420288: An InputGroup whose field starts with text shows its InputClear from the first render, instead of a microtask later.
- 4577f9a: An item highlighted as its list mounts, like a Command's `defaultValue`, now scrolls into view, as it does when you move the highlight.
- cb87d50: Listbox, Select and the other lists scroll an option fully into view while an ancestor is scaled, like a popup that scales in as it opens.
- d220d37: Typing in a menu that just reopened starts a new search, instead of adding to what was typed before it closed.
- 7d2667b: On iPad and iPhone, a tap on a modal's button whose finger moves a little now clicks. A drag that would scroll the page behind the modal is still stopped.
- 55d6d72: A popup with `presentation="auto"` opens as its default where the window has no `matchMedia`, like jsdom, instead of throwing.
- 1bd803f: A read-only Rating's stars are inert, so the image holds nothing focusable and passes axe. Its native radios still submit with the form.
- b69e6f4: Pressing or dragging a Slider with a mouse or a finger focuses its thumb without making it `:focus-visible`, so the focus ring shows only for the keyboard, as on a native range.
- 0049e24: On iOS Safari, a tap on a Slider's track or a Color Picker's area or channel slider no longer also clicks a button just beside it.
- fac67bf: A submenu opened with a click or a key and closed with Escape before the hover delay ends stays closed, instead of opening again while the pointer rests on its trigger.
- 786e6e0: Canceling a typed change in a date, time, email or number input puts the value back without throwing.
- 1b184b4: Text matching no longer throws on its first call when a global `window` has no `addEventListener`, as in React Native.
- e157932: A trigger menu with an empty part reopens with Control+Space on a query that matches nothing, after its content unmounted on close.
- e3322b2: A waterfall row with more than one cell no longer warns that its cells share a key.
- a5f9594: Parts write their attributes faster the first time an element binds, which speeds up mounting long lists of web components.

## 0.1.0-beta.19

### Patch Changes

- 3bf9eef: A component an agent reads while it's hidden, like one in a closed tab panel, keeps the name it had when one of its parts named it. Replaced while hidden, the fresh one takes back its ref and leaves no nameless copy off the page.
- 3c7c0df: The agent leaves out a component's items that a person can't reach, like ones in a `hidden` ancestor or under `display: none`, the way it leaves out such a component. `snapshot`, `query` and a step by an item's text no longer offer them. Items in a list's own closed content are still read, since opening the list shows them.
- 3c6a682: When an agent opens a closed list for a moment to read its items, like a Select it sets by label, focus stays where the person has it. The list no longer takes focus as it opens, sends it to the trigger as it closes, or makes the page inert while it's open.
- d985a1d: The agent no longer names an open Dialog, Alert Dialog, Drawer or Popover by a button inside it, like Close. With no title or trigger to name it, its content's `aria-label` or `aria-labelledby` does.
- 145f4ed: An agent reaches and reads more of the page in one call. A `press` finds a button by its exact text in the open component that holds it, or by a row's name and the button's text. A name can carry its tab or section in front without `>`, like `"Email deploy failures"`. The snapshot ends with a `closed` entry naming the closed tabs and sections. An open dialog or popover lists its own text, an empty field lists its placeholder, and a row's text runs to 200 characters on its first component. `query` with `closed: true` alone shows the first 3 rows of each closed place and counts the rest, and `gone` stops at ten. When `allow` isn't answered in time, the error says the step didn't run and to tell the person.
- 357fa1c: An agent's snapshot names a list's items on the page by the labels its data gives, like an `items` function's, so a label copied from the snapshot is one `act` takes.
- 145f4ed: `query` with `closed: true` returns `{ error }` when `allow` isn't answered in time or the call is cancelled, and `act` keeps a wrong guess as a failed step when that happens. The tools `registerTools` registers return an error as their result when a call throws.
- 0d77e53: The agent lists a closed popup's triggers in page order, the same in every framework.
- 11fa2b8: `loadMore()` after a page failed or was cancelled now asks for that page again, instead of skipping it.
- 287cab6: A closed Popover, Hover Card, Dialog, Alert Dialog and Drawer waits for its first use to set itself up, like Menu and Tooltip, unless it has `open`, `defaultOpen`, a `controller` or a `presentation`. Parts that aren't shown take less work to mount in every framework.
- e39ddd3: A controlled color picker whose value the owner keeps now keeps its thumbs and color on that value, instead of moving with the user.
- db8f09f: A popup whose first focusable element is in a roving group, like a color picker's presets, focuses the item that holds the group's tab stop: the selected preset, or the first when none is selected. It used to take the first item while a framework was still rendering the stop's new place.
- 266ee64: A key on an Image Cropper's zoom input in React no longer changes the crop again after `onCropCommit`, a pixel from the crop it committed.
- 13a20b7: A Date Input or Time Input that a user changes, by typing, stepping or pasting, fires native `input` and `change` events on its form, like Select and Number Input do. A form reset fires none.
- e3d2015: A disabled `<ui-toggle>`, `<ui-checkbox>` or `<ui-switch>` takes a `pressed` or `checked` written from script, by property or attribute, like a native input's `value`. Presses, the `api` and agents still can't change it while it's disabled. Inside a toggle group or a disabled checkbox group, the group still decides.
- 85e9e8c: A field around a plain control lets go of a control that a field nested later takes, and takes back the label, description and name it wrote on it. In WebKit, the two fields no longer write the control's description back and forth without end.
- 85b8ff8: A field nested in another keeps its label, description, control and `required` when its element keeps a `data-slot` of its own, like an element it takes with `as-child`. The outer field no longer takes the nested field's control.
- 3c9f2ae: An image cropper starts its first image's crop at `defaultCrop` even when the default arrives after the cropper is made, like the web property set on a `<ui-image-cropper>` already in the page. `defaultCrop` is now on the element's type.
- a064071: An image cropper's `setCrop`, from a controller, an agent or the web element's `crop` property, keeps the crop inside the image, at `aspectRatio`, and no smaller than `minWidth`, `minHeight` and `maxZoom` allow, as a key or a drag does. A crop saved under other limits is enlarged to fit the current ones.
- ac5d54f: Tabs and Segmented Control indicators no longer throw when their list binds before it's in the page, like inside a template a framework clones from.
- 7d85ff4: A press on a button inside an input group that removes the button, like a file's remove button, no longer moves focus to the group's field.
- b6cc642: A sheet in iOS Safari keeps its full backdrop dim once it comes to rest, instead of dropping to about half.
- 097df87: A press on a native label written inside a range slider, like a Field's label with `as-child`, focuses the first thumb.
- 2d5c7c3: An arrow key or Page Up and Page Down on a disabled option at the end of a listbox that doesn't loop now stays on it, instead of moving to and selecting the option before it.
- f8f3301: A Menu radio group without a `name` keeps the person's choice after the menu closes and its content unmounts. It's kept by the group's place among the menu's unnamed radio groups, so give a group that's shown only some of the time a `name`.
- bcba6a2: Item icons in a menu inside a menubar put `data-has-icons` on the menu's content, as they do outside a menubar, and no longer on the bar, which web components marked while the menu was closed.
- cc6d49e: A press on a native `<label>` for a control that takes no focus itself, like a web color picker, focuses into it the way a field's own label does: its input, or its area's thumb.
- c11c03d: Tab from a navigation menu's last item past an open panel in a viewport leaves the page when nothing focusable follows the menu, and the panel closes. Before, focus went back into the open panel and never left.
- 6474fcb: A tap beside a sheet opened from inside a popup rendered into a `container`, like a Select sheet in a Dialog, now closes only that sheet, as it does without a container.
- b8b25ff: Page Up, Page Down, and Shift or Alt with an arrow key on an empty number input now step by the large or small step, as they do from 0.
- 88e304f: Alt with an arrow key in a percent or whole-currency number input now keeps adding small steps, and the text shows them, like "12.1%". A value off its step shows its decimals too, like "$3.015".
- c4f14ac: An OTP Input whose app rewrites the typed code, like into capitals, no longer lets a partial code pass validation in Svelte and Vue: the input's `pattern` asks for the whole code again once the rewritten value is in place.
- a07c1cc: A popup's `setOpen(open)` does nothing when the popup already is, or is changing to, that state, as its docs say. A view that writes `open` back from `openchange`, like a web component's `open` property, no longer reopens the popup and moves focus. So `setOpen(true)` on a popup that opened on hover no longer keeps it open once the pointer leaves; `open()` still does.
- a404878: A React Date Picker input whose date the app set reports `null` when it's cleared. Its text no longer changes behind React's back, and every Date Picker input writes its text again after a form reset.
- bceabfe: A Number Input that starts empty reports `null` when it's cleared after a step, instead of keeping the stepped value while the field shows nothing.
- 3cce759: A collapsed resizable panel stays collapsed when the panel next to it reaches its `maxSize` and can't take the rest, instead of reopening below its `minSize`.
- 8b19d98: A sheet sets `--available-height` and `--available-width` on its content, the room it has above the on-screen keyboard, so a `max-height: var(--available-height)` written for the popover fits a sheet too.
- 7df40cb: A sheet swiped down on iOS closes when the swipe's momentum stops a pixel or two short of closed, instead of snapping back open.
- 655c279: On iOS, a sheet moved by the browser's scrolling (`data-driver="scroll-snap"`) can be dragged down from content or a list scrolled to its top, instead of the content rubber-banding in place. Its viewport contains overscroll, so the page behind still doesn't scroll.
- fc57235: Holding a key no longer runs an older `repeat: true` shortcut that a newer one on the same keys replaced.
- ac251ff: A shortcut for a symbol, like `"?"`, now runs when the layout needs Shift to type it, like Shift+/ on a US keyboard.
- 10724dd: The `ui-sdk` skill offers to report a bug it finds in ui-sdk. With the user's yes, it searches the existing issues, writes a failing test as the reproduction and shows the issue before filing it.
- 4d5171e: `createStickToBottom` keeps following when a field or a widget inside the scroller uses an arrow, Home or Page Up key, like the caret moving up in an input. A key that scrolls the scroller still lets go.
- ce26b93: `createStickToBottom`'s `prepend()` keeps the view in place when it's called right after older rows went in above, instead of jumping it by their height. Rows added above keep their place without it, and the docs no longer ask for it.
- c74cb9d: Tabs keep the panel a person was on when an agent's change selects another tab. The panel stays mounted and hidden, so what they typed there isn't lost, until a person selects that tab and leaves it. Before, the panel unmounted the way it does when a person switches tabs.
- e028570: Typing P in a time's AM/PM segment now chooses PM in locales whose AM name also starts with P, like Malay, Lithuanian and Latvian.
- 0b280f6: A toast swiped a short way and held still before release snaps back instead of dismissing, as a slow swipe does. A quick flick released at once still dismisses.
- 7d58400: `toast.promise()` with a function that throws before it returns a promise shows the error toast, as a rejected promise does, instead of leaving the loading toast up and throwing to the caller.
- 0df3568: A tree's rows written again as new elements under the values they had keep `aria-posinset` and `aria-setsize`. Before, the old elements letting go took the values out of their parent's order, so the rows lost their places.

## 0.1.0-beta.18

### Patch Changes

- dacbb42: Aborting an `act` call that waits behind another one, like a call waiting on a confirm the person hasn't answered, now settles it at once with its step cancelled. It used to wait until the call ahead of it finished. The cancelled call never runs, and the call ahead of it keeps waiting for its answer.
- f34088c: The agent lists the components in a closed web popup, like the fields of a dialog that was open, with `offPage: true` and the state they had, as it does in React. Private fields stay out, as they do when they leave the page.
- d01d785: The agent names a closed web popup by its trigger and leaves out its hidden title and description, as it does in React.
- 89e15f7: The agent names a web field without a label by its control, like `aria-label` on its input, as it does in React.
- 433d08b: A Field around a password, card or one-time-code control reads its error text as `"[redacted]"` to an agent in web components too, like it does in React.
- 1b357fa: Input: `setValue` with text on an `<input type="file">` now returns `false` and changes nothing, where it threw the browser's error and kept the text as the value. An agent's `setValue` step on one fails with the value the field holds, and its `values` and the next snapshot no longer report text the input never took. `clear` still empties it.
- 898012f: The agent bridge reads an item's label with a space between its blocks, as it reads on the page. An item that holds a name and a price in two elements was listed as `Starter$12`, which an agent had to send back to choose it. It now reads `Starter $12`. A component's label, title, description and button text read the same way.
- 9a7bdc0: Before an agent's `setValue`, the bridge now opens only a component with an `open` state to look for its items, and once per step. It stops waiting when the list stays closed, like one the app keeps shut until the text has an "@". A component whose api has a `setOpen` for something else is no longer opened, and such a `setValue` no longer waits about 4 seconds.
- 4ebaab3: An agent's `setValue` that names an item of a Select, Combobox or Listbox by its `itemToValue` key now sets the item's own value. Before, a list whose values are objects stored the key as text and answered `ok: true`. A list whose data holds object values lists each item by that key in the snapshot, where it read `[object Object]`.
- 9fa3dd1: The agent doesn't list an open web popup's own trigger among its buttons, so an open select or combobox offers the same actions as a closed one.
- 38efb10: An agent's snapshot lists a component's `items` and `buttons` in the page's order, and what left the page in the order it was listed, the same in every framework.
- 3930e19: The agent bridge redacts only what a private field holds. Password Input's `visible` read `"[redacted]"` in the snapshot and in a step's changes, so an agent offered `setVisible` couldn't tell what it would do. It now reads `true` or `false`, and so does `open` on a list inside `data-agent-secret`. The value stays redacted.
- a250f6e: Agent: a `set` step whose component unmounts while it runs, like a to-do that moves to a Done list once it's checked, no longer fails with "didn't take". The step ends as done, since the component it changed is gone and can't be read again.
- ea48fe1: `agent.subscribe` reports changes to the components `snapshot` lists. A change to a component that's hidden when it changes isn't reported, apart from it opening or closing. `observe` still reports every change.
- d5c6249: An agent's step that changes a value its component commits, like a Slider's or a Number Input's, now calls `onValueCommit` once, when the step has taken, with `source: "agent"`. It never fired for an agent, so an app that saves on commit missed an agent's change. Only the component the step names commits. A change that didn't take commits nothing, and neither does a value set from code or one a callback sets on another component, as before.
- 8250b4d: The agent's snapshot names a web component Slider by its Field's label, as it does in the other frameworks.
- 3f1cde1: Carousel takes `disabled`, which turns it off for now, like at a breakpoint where the slides lay out as a grid. The parts drop their roles, slide labels and inline styles, slides stay reachable, the viewport stops paging, and the controls hide. Turned back on, it measures again and shows its page.
- 25a3d2a: A Carousel's content reads `--carousel-display` for its layout, flex by default. Set `--carousel-display: grid` to lay the slides out in a grid. The style stays inline, so server-rendered carousels lay out before they hydrate.
- cbd887e: Carousel: each slide gets `--carousel-item-progress`, from -1 a page behind to 1 a page ahead and 0 at rest, on every frame of a scroll or spring.
- d0d1b07: In development, a Carousel with `loop` says in the console when it can't go round seamlessly and scrolls back to the first page instead, with why: too few slides for a page to either side of the current one, or content that doesn't lay its slides out by CSS `order`.
- 25766c0: A looping Carousel no longer scrolls back when Next or Previous is pressed again before the last step lands. A step the slides can't rotate for yet waits while the slides keep moving, then goes on the same way.
- d445dc1: Carousel: a press on a slide peeking in at the edge pages to it, with the reason `item-press`. The slide is inert while it's out of view, so the press used to do nothing.
- 1f54804: An agent's `setAll` on a checkbox group checks or unchecks every enabled checkbox instead of failing the step.
- c81d202: A checkbox group given its value out of order now reads it in its checkboxes' order from the start.
- bfa4470: Combobox, Command, Select's search field and Autocomplete keep their list's filter while an input method composes text, like `とうk` on its way to `東京` or a dead key's accent, and filter once it's committed. Their query change callbacks (Autocomplete's `onValueChange`) get `details.composing`, typed as `TextChangeDetails`, and report the committed text again with `composing: false`. Android keyboards and Hangul, which compose ordinary typing, filter as before. Async options' `setQuery` skips text that's still composing.
- 7e93fda: A Combobox create option with a minimum length stays hidden for shorter text, instead of freezing the page in web components.
- 1b06029: In Vue, a Combobox with its input in the popup keeps the trigger in the tab order while the list is open.
- 01e2e3d: A native `<label>` for a web Date Input or Time Input focuses the first segment wherever it's pressed, not the segment nearest the press.
- 60e18e1: Parts take less work to render, bind and update, most of all in Solid, and a closed Menu waits for its first use to set itself up.
- f57c90a: A Field whose control already has focus when it mounts, like one with `autoFocus`, shows `data-focused` right away. One that lost focus while hidden, like inside a hidden `<Activity>`, no longer shows it when it's back.
- 7e93fda: A field without a label keeps the name a native label around its control gives it, so every radio in a row of choice cards is named.
- 3280bf1: Tabs and Segmented Control indicators get `data-visible` once they have a position, like the Navigation Menu indicator. Before then, like on a server-rendered page before its script runs, their variables are unset, so a marker can stay hidden with `:not([data-visible])`.
- 045ee98: Tabs, Segmented Control and Navigation Menu indicators take `followHover`: the indicator follows the item under the pointer, and goes back to the selected, checked or open one when the pointer leaves.
- dea5a58: Tabs, Segmented Control and Navigation Menu indicators: the right and bottom offsets, like `--active-tab-right` and `--active-tab-bottom`, stay exact when the list has a fractional size. They used to be off by up to half a pixel.
- c78056f: A Tabs or Segmented Control indicator keeps its last box while an ancestor hides the list. It wrote an empty box there, so showing the list again animated the indicator from nothing to the selected item.
- 56f180f: Escape in a filled Input that has a Clear part clears it, like pressing Clear, and stops there, so a dialog around it closes only once the input is empty.
- 7e93fda: A label that names a control by `for` names it once the control drops its own label reference, like a Select trigger without a SelectLabel.
- 6d6d236: A label built on a native `<label>` names and focuses the control inside a slider or number input it points at, and a press on any label for a checkbox group focuses the group's first checkbox.
- c4d98a8: A press on a label that names a checkbox, switch or radio moves focus to it as it checks it, as a native label does.
- cabebb5: A menu's groups, labels, separators, radio groups, item indicators, content and viewport no longer update on store changes they don't show, like a highlight moving.
- f52f049: The arrow keys, Home, End and typeahead in a Menu skip items the page hides with `hidden`, `display: none` or `inert`. Focus used to land on the hidden item and stay out of sight.
- 7b835b0: A menu whose only icons are on submenu triggers gets `data-has-icons` when it opens, not only when it starts open.
- 0da01a3: Pressing a Menubar trigger whose menu opened when the pointer rested on it keeps focus in the menu, as a press that opens the menu does. The press used to leave focus on the trigger with the menu open, so letters searched the triggers and Enter closed the menu.
- 7e93fda: A native label that names a control gets an id of its own, so it never shares one with a `<ui-label>` and names the wrong control.
- ef2d737: A Navigation Menu switches to another trigger at once when the pointer moves along the bar to it. A wide panel's safe area used to cover that move too, so the switch waited for the pointer to rest. Crossing a trigger on the way down to the panel still keeps the panel.
- b930273: ArrowDown on a navigation menu trigger now moves focus into the panel it opens when `value` is controlled, as it already did uncontrolled. In React, focus used to stay on the trigger.
- 48bb644: Popovers, menus, selects, comboboxes, autocompletes, date pickers, tooltips and hover cards close with reason `anchor-hidden` when the element they sit beside stops rendering while they're open, like a trigger a breakpoint hides. They used to stay open with nothing showing them, so the next Escape or outside press went to a popup nobody could see, and they came back open with the trigger. Cancel the change in `onOpenChange` to keep one open.
- 114d8c9: A dialog or popover with no exit animation sends focus to its `finalFocus` as it closes, as one with an animation does.
- d6d48c9: A Menu or Popover with several triggers gives the trigger id to the first one rendered in the server's HTML too, instead of to every trigger. When that trigger leaves while the popover is closed, the next one takes the id.
- 08e1538: An `initialFocus` you set on a Dialog, Alert Dialog, Drawer or Popover now applies when touch opens it too, like a search dialog that focuses its field. With the default `"auto"`, a touch open still focuses the content, so no on-screen keyboard appears.
- fda6df7: A popup's content and backdrop keep `data-ending-style` until both exits finish and the popup hides. Content with a shorter exit, or none, lost it early and ran back to the open look while the backdrop still faded.
- 359cbf3: A non-modal popup closes when Tab takes focus out of the page, like from its last control when nothing after its trigger can take focus. Before, focus landed on the body and the popup stayed open.
- a71389a: With `items` on the root, an item disabled by its own `disabled` prop can't be chosen, highlighted or found by typeahead, as without data.
- b1dcc33: A Select's highlight no longer moves to the item that scrolls under a resting pointer after a key like End, which WebKit reports as a pointermove without movement.
- f884ac5: A Select with `items` on its root shows its value's icon in the trigger from the start, not only after the list has opened once.
- a937036: A Drawer with `side="right"` or `side="left"` stays on that side in a right-to-left page in Vue. Its viewport read the page's direction before it was in the page, so the sheet opened on the opposite edge.
- 7b35172: A resting Drawer whose content shrinks stays on the edge of the viewport it's attached to. It used to start the resize lifted by the height it lost, leaving a gap below it, and then slide back down.
- bd7d0c7: A swipe on a scroll-snap sheet that's closing no longer scrolls it back onto the screen before it's removed.
- 8250b4d: A Slider's thumb input no longer sets `pointer-events: none`, so browser automation tools that only target elements that take pointer events can find it and fill it. Presses still land on the thumb, since the input stays clipped.
- 3ec94a9: Tabs: with `activation="manual"`, Tab and Shift+Tab from a focused tab now leave the tab list, where they could stop on the selected tab first. The tab stop stays on the focused tab while focus is in the list, and goes back to the selected tab once focus leaves, so entering the list still lands on the selected tab.
- bb2b57f: Tabs that add a tab and select it in the same update now give it the direction the selection moved and scroll it into view, in every framework.
- 8636bcf: The arrow keys, Home and End in Tabs skip tabs the page hides with `hidden`, `display: none` or `inert`. They used to select the hidden tab while focus stayed where it was.
- 8c1d281: A trigger menu inside a token input now marks the editor with `aria-autocomplete` and `aria-haspopup` as soon as the editor is in the page. In Svelte and Solid, and in React with the menu written before the editor, they used to appear only after the first keystroke or focus.
- d6174a5: A ToolbarButton that renders a Toggle is one item in the toolbar: it keeps the tab stop, and the arrow keys move past it.
- 3f14aca: A press on an `aria-disabled` tooltip trigger leaves its tooltip open, so the tooltip that says why the control is unavailable stays while someone tries it.
- d438ee3: A tooltip whose content hides a part reads its blocks with a space between them, so its trigger is described as "Olivia Martin Admin", not "Olivia MartinAdmin".
- 6c1ea68: A Tree item keeps its depth when a render yields between its branch and the item, like a React hydration that pauses inside an expanded branch. The item rendered one level too shallow there, and React reported a hydration mismatch on `aria-level`, `data-level` and `--tree-level`.
- 54187a7: A trigger menu connected through `editor` is named in `agent.snapshot()` by its field, like one with a `TriggerMenuInput`.
- a56b595: A trigger menu with `open` controlled no longer announces its unfiltered suggestion count as it closes.
- edab573: A `<ui-switch>`, `<ui-checkbox>` or other form control that starts `disabled` works once `disabled` is set back to `false` in jsdom. It kept `aria-disabled` and `data-disabled` and ignored presses, since its own `disabled` counted as a fieldset's, which only `formDisabledCallback` cleared and jsdom never calls it.

## 0.1.0-beta.17

### Minor Changes

- cede51f: An agent's step now finds its component on another tab, on another page of a pagination, or in a closed section or collapsible, and opens what it is behind. A place before the name, like `"Email > Deploy failures"`, picks between look-alikes, which carry a `section` in the snapshot. A tab or section inside `data-agent-confirm` isn't opened to look. A `set` step fails when its value didn't take, so a step that saves can go last in the same call. A step that names something that isn't there lists what the closed tabs and sections hold, and names an open modal that covers the page. `press` takes a near miss of a button's text, like `"Mark as paid"` for **Mark paid**, and a name can put a component around it first, like `"dialog > Status"`. An `expect` step checks a value, a checked state or a row's text without changing it, and stops the call when it differs. `query` takes `closed: true` to read the other tabs and closed sections in one call. A list with more than 10 items in its data now says how many it has, as `more` on its snapshot entry, and `query` takes `from` with `within` to read a list past its first 50 items. `act` now checks the shape of the whole call before any step runs: a step with a key other than `ref`, `action` and `args`, or `args` that isn't a list, fails with what to send. A number outside a component's `min` and `max` is refused, where it used to be clamped, and a number sent to a text field, or to a list whose values are text, is stored as text. The bridge carries `agentTools` as `agent.tools`. `agentTools` lists `act` first, with descriptions that plan a whole task in one call. Text inside `data-agent-hidden` no longer names a component or a section, and a field hidden since it mounted is left out of a call's `values`. In web components, `data-agent-confirm` on a part with no value, like a collapsible's trigger, now asks the person before any step on its component, and shows as `confirm` in the snapshot.

### Patch Changes

- 47aac04: The agent's `setValue` names an item of a Select whose values are numbers by its label, as it does for string values.
- bd24ba4: `@ui-sdk/core` exports `SlotProps`, `Named`, `BaseSlotProps`, `Feature` and `Listener`, every type a primitive's inferred type names, so a package that ships its own primitive can emit or bundle its declarations without a TS2742 error or a copy of core's files.
- 926dab8: Under `exactOptionalPropertyTypes`, `Tooltip` typechecks in an app that checks its libraries, and a primitive's `change()` takes an `event` that may be `undefined`, like `change("open", false, { reason: "trigger-press", event })` from a method whose `event` parameter is optional.
- ab68711: The Tabs and Segmented Control indicators measure again when the reading direction changes at runtime, so they stay under the selected item.
- ab6d721: A `keydown` or `keyup` with no `key`, like the one Chrome's autofill sends a field, no longer throws in a Listbox, Tree, Menu or Select around that field.
- 30e788c: A menu opened only from its `MenuContextTrigger` now writes shortcuts for the platform, like `⌘D` and `aria-keyshortcuts="Meta+D"` on Apple devices.
- 26a1326: A menu with submenus lets go of each submenu when it closes. Before, every open and close kept the closed submenus, their elements and their listeners in memory for as long as the menu was on the page.
- 5c98052: The missing-name warning skips parts inside `aria-hidden="true"`, since screen readers never reach them.
- 181acce: A popup lets go of its content once the content unmounts. Before, a Popover whose content renders right after its trigger kept that content in memory for as long as the Popover was on the page.
- 468f37e: A non-modal popup opened without a trigger, like a popover a controller opens from a table row, sends Tab and Shift+Tab on from the element that had focus when it opened. Before, Tab went on from wherever the popup sat in the page, often to the body, and Shift+Tab didn't go back.
- 27bd6f7: A toast region, or any layer bound with `bindPersistentLayer`, moves back on top only when one of ui-sdk's own popups opens. A popover from the page or a browser extension is left where it is. Before, an extension that also keeps its menu on top, like a password manager's autofill menu, raised itself and the toast region over each other until it gave up.
- 5609b96: A bottom sheet swiped off the screen closes as soon as it's out of sight, except on iOS, where the page still shows under Safari's toolbar. Before, it stayed open for up to 120px below the screen, and the next swipe could bring it back.
- 53a2c68: Toasts show where `ResizeObserver` doesn't exist, like jsdom without a polyfill. They measure their height when they mount and when their content changes, but not when they're resized. Before, every toast threw as it mounted.
- 5dbbc2e: A trigger menu that lets go of its editor now removes the `aria-haspopup`, `aria-autocomplete` and `aria-controls` it wrote there. Before, they stayed on the textarea and pointed at a list that no longer existed.
- 703af01: web.css no longer makes Chrome restyle the whole page on every DOM insertion when the page has a Combobox input with no trigger right after it, or any Date Picker. Those parts look the same as before.

## 0.1.0-beta.16

### Patch Changes

- 0e2349b: Escape closes an open layer like a tooltip before it runs a page shortcut for Escape, whichever started listening first.

## 0.1.0-beta.15

### Patch Changes

- 8060d16: A trapping popup like a modal Dialog brings focus back when a Tab leaves it, as Safari's default Tab does from a last text field followed by buttons.
- a34bd86: A swipe that starts on a drawer's handle moves a drawer using the scroll-snap driver.
- 79d05d1: A field finds a control that takes its role after it arrives, like the button inside a `<ui-select-trigger>` added one element at a time, so its label names and focuses it.
- 358d845: Escape closes a submenu the pointer opened while focus is still on its trigger, and leaves the menu around it open, as it does with focus inside the submenu. A second Escape closes the menu.
- a2dfb9e: OTP Input reads another script's digits, like Arabic-Indic "٤٨٢" or Persian "۴۸۲", as plain ones when its pattern doesn't take them as they are, so a code typed or pasted in them goes in.
- 145936f: A quick click on a Menu or Select trigger no longer counts as a press held to drag when the page is busy rendering what it opened. The hold is timed by when the press and release happened, not by when their handlers ran, so the menu no longer closes and the select no longer chooses the option under the pointer.
- c321356: A sheet no longer scrolls a popup opened from inside it when focus moves into that popup, so a nested sheet's long list opens at its top.
- 13e84a2: A toast whose title already ends a sentence, like "Saved.", is announced without a second period before its description.

## 0.1.0-beta.14

### Patch Changes

- 8573f8f: `agent.act` takes an optional `{ signal }`. When it aborts, a step waiting on `allow` fails as cancelled and later steps don't run, so a chat's stop button can end a confirm nobody will answer.
- 1869178: Agent: a table's header row adds no row text to the controls in it. A sort button in a header used to carry the other column titles as its row, so a step naming one header was refused as ambiguous.
- 4be6e4a: Names read from content put a space around a child that isn't plain inline, like a flex item or an inline-block, as Chromium does. An agent's label for `<button style="display: flex"><span>Read</span><span>Swedish orders</span></button>` is "Read Swedish orders", not "ReadSwedish orders".
- b8abeb6: An `act` step that names a component by its label no longer lands on an open component whose label only holds the same words, like an open Collapsible "Read live-system.png" for a step naming the Button "System". The step is refused with both refs, as it is while nothing is open.
- 855bc7f: The agent bridge leaves out a component inside a popup that's animating out (`data-ending-style`), so a step right after a person's choice in a menu isn't ambiguous with the field the menu belongs to.
- b4dbe88: Inside a `Field`, `ComboboxChips` takes the name the field's label gives the input, so screen readers no longer announce an unnamed toolbar.
- 1086598: A composed Command group renders shown on the server while there's no query, instead of `hidden` until its items bind, so the list doesn't jump on hydration. This also covers Trigger Menu groups.
- 2930633: Dialog and Alert Dialog: while one Close part's action runs, the other Close parts get `aria-disabled` and `data-disabled`, since presses on them are refused until it settles.
- fb6945a: `formatShortcut("")` and `ariaKeyshortcuts("")` return an empty string instead of throwing, so `useShortcutHint` renders nothing for a shortcut with no keys.
- f5d0ab3: A popup's exit no longer waits on scroll-driven animations inside it, which kept it mounted for 100 seconds after closing in Firefox.
- 99d761e: The visible value of Progress and Meter is hidden from screen readers, as the docs say, so the value is read once through `aria-valuetext`. Chromium used to expose its text under the bar too.
- ddee2a4: Keyboard focus moving to another trigger of an open shared Hover Card or Tooltip moves the popup to it at once, as the pointer does, instead of closing it and opening again after the delay.
- 08b86f2: A popup whose `initialFocus` points at something that can't take focus, like a disabled button, focuses its content instead of leaving focus on the trigger behind it.
- 7053edd: `createMove`'s Alt and arrow nudges land on `step`'s grid, as drops do, so a `step` below 1 nudges by that step instead of rounding to whole units.
- bb8ae12: Arrow keys in a Navigation Menu's list skip a top-level item that's hidden, like one a responsive bar hides when it doesn't fit, instead of stopping on it.
- 349836b: Enter in a Command search with nothing highlighted no longer submits a form around the Command, like a popover's in-place content inside a page form. A Popover whose content holds a form and renders inside another form warns in development, as Dialog and Drawer do.
- 0f8f075: Two copies of core on one page, like an app and an embedded widget, no longer give two anchors the same name, so an open popup stays at its own trigger. Labels without an id get ids apart too.
- f1f87a3: Select's search field no longer writes the old query over text its own `onChange` flushed, so the highlight moves to the first match.
- 4c9967d: A `keydown` with no `key`, like the one Chrome's autofill sends, no longer throws in the shortcut listener on pages with a `ToastRegion` or any registered shortcut.
- 41ade18: A side popup that shrinks to fit beside an anchor at least its width settles in one place. Once it moves inside the anchor, it stays there while the anchor and the viewport don't change, instead of swapping sides every frame as its width changed.
- 911474e: The `ui-sdk` skill's agent checklist no longer says to put `data-agent-hidden` on a toast region, which hid every toast from agents. The region is already left out while it's empty.
- 1d3cd49: Enter and Space press a Button or Toggle rendered as an SVG element, which has no `click()`, instead of throwing.
- 69078df: A tab selected by a click or an arrow key scrolls fully into view inside a scrolling list. Browsers don't scroll a half-hidden element they focus, so a tab cut off at the list's edge used to stay cut off.
- ef6d8ce: A `ToastRegion` without `toaster` no longer throws "Expected a toaster from createToaster()" when a second copy of `@ui-sdk/core` runs in the page, such as after upgrading during `next dev`.
- e9cf7aa: Trigger Menu: a field whose value React controls through `onChange` keeps the typed trigger and opens the list. The menu now reads an edit once the input event has reached the window, after the owner's own listeners.
- 279e7e1: A Trigger Menu closes when its Empty part or its last row unmounts, so an Empty shown for one trigger no longer keeps an empty menu open, and swallows Enter, for the next one.

## 0.1.0-beta.13

### Patch Changes

- fc65a63: An agent takes no action on a component in an inert region, like the page behind a modal dialog, and leaves out one hidden with `visibility: hidden`. A File Input refuses text as a file, and a step named after an inherited method, like `constructor`, is refused cleanly.
- 553401b: Keep focus on the item the pointer reaches right after the press that opens a menu. The menu's own focus, a frame after the press, used to take it back.
- d17bb74: A carousel behind a modal dialog or drawer is now inert, like the rest of the page. Its slides and viewport stayed usable, because the slides are a live region and live regions stay live over a modal.
- 702c30f: `Preferences` accepts a preference from `createPreference` or `createColorScheme` under `exactOptionalPropertyTypes`, whose `storage` can be `undefined`.
- e741e64: Mounting a Field, Select, Combobox or Autocomplete inside a synchronous `act()`, like Testing Library's `render`, no longer logs "An update was not wrapped in act(...)". The store writes their parts make as they bind now land in the same commit.
- e7f240f: `stageChanges` finds a control by its ref on a page longer than an agent snapshot, where it used to skip the change. `parseNumber` and `isPartialNumber` refuse a group separator after the decimal one, like "1,234.98,7654". A Date Input or Time Input outside `min` or `max` matches a Field Error's `rangeUnderflow` or `rangeOverflow` in every framework, as it already did in web components.
- e0252d3: `createStickToBottom` keeps the rows in view still when rows above them go, also when the rows sit in a wrapper, like a Scroll Area's content. Before, only rows that were the scroller's own children stayed put.
- d757d5c: Text typed into a Combobox, Autocomplete, Command, Number Input, Date Picker or Color Picker before a Vue or Svelte page hydrates now stays, as it already did in React. Vue and Svelte write a field's value while they hydrate, so the text is read as the first component is made and goes in once hydration is done.

## 0.1.0-beta.12

### Patch Changes

- 1cae2d1: With `autoHighlight` and a controlled `query`, Combobox now highlights the first match of the query you typed, not the one before it.
- bc93b25: A Command whose `query` and `value` are both controlled now calls `onValueChange` in the same event as `onQueryChange` when the text changes from typing, Escape or `setQuery`, so an app renders the new text and the new highlight together. Before, the highlight was asked for a render later, which Solid's diagnostics reported as `EFFECT_WRITES_OWN_SOURCE` and `EFFECT_RELAY_TEAR`.
- 4217a40: A drawer now styles and lays out its content once as it opens, instead of twice, or three times on a phone. Opening a drawer with long content is faster. A top drawer in a right-to-left layout now opens at the top instead of the bottom.
- d2f3fa0: Importing Pagination no longer logs a development warning about its `link` part, or throws when strict mode is on.
- 337bfaf: `web.css` now styles Input Group and its clear button, Select's label, Number Input's scrub area, the item icons in lists, menus, tabs and toggles, `data-slot="visually-hidden"` text, and a wrapper that adds an icon beside Command's search field.
- 1e6aef9: In web components, an agent now names Tabs by their list's `aria-label`, as it does in React.

## 0.1.0-beta.11

### Patch Changes

- 56a7c93: When a name fits more than one component, the agent's error now also says how a page tells them apart: a word in one label the other lacks, like a verb or the row's name.
- b30d156: Let an agent call a component's own `run` action with the arguments it takes. Only Command's `run` names one of its commands, so only Command checks that the command is shown and reads its marks.

## 0.1.0-beta.10

### Patch Changes

- 0410825: Keep focus where it was when a Calendar or Date Picker day before `min` or after `max` is pressed. Those days no longer get a `tabindex`, so no browser can focus them, as the docs say.
- 8760bba: Report the last pointer event, not the Escape key, when Escape puts an Image Cropper's crop back after a pan, as every other drag does.
- ef33d41: Open a Date Picker on the selected date, else today, each time, as the docs say, instead of the day browsing stopped on last time. Each open turns the calendar back to the selected date's month, or with nothing selected to the month it started on, like `defaultMonth`, which `onMonthChange` hears with reason `"imperative"`. A roving focus group whose key is set back to `null` now forgets the item focused last.
- 211b82a: Return focus to the next control when a dialog's action removes the element that opened it, like a confirm dialog that deletes its row. A dialog opened without a trigger now remembers where the element focused before it sat, a return target removed as the close renders hands focus on, and `finalFocus` applies to a dialog unmounted while open.
- 81943ed: Give each `FieldDescription` an id of its own, so a control with two descriptions is described by both.
- 65406ef: A form reset returns a controlled Input with a `defaultValue` to that default, through `onValueChange` with reason `"reset"`, as Textarea and the other form controls already did. The reset used to read the element's own default, which React moves with a controlled input's value.
- fc97b27: Leave a `value` wrapper another layer added after a text control bound, like a testing library's, in place when the control unbinds, so it keeps hearing writes under React StrictMode.

## 0.1.0-beta.9

### Patch Changes

- fcb4382: Dialog and Popover content take `inline`, which renders the content (and a dialog's backdrop) where it is in the page instead of the top layer, so it can stay inside a frame. An inline popover is placed by your CSS.
- da25ba4: Combobox, Autocomplete and Listbox controllers take `highlight(value)` and `getHighlighted()`, so code can put the highlight on a particular item, like the row a cascading picker came back from. `onHighlight` fires for it, and the item scrolls into view. While focus is outside a Listbox, `highlight` gives the option the tab stop instead.
- 7a18902: An image cropper's handles go beside its selection, not inside it, so assistive technology reaches them: a slider's children are hidden from it. Each handle gets its place on the selection's edge or corner as an inline style. Move `ImageCropperHandle` out of `ImageCropperSelection` into the viewport, and drop any CSS that placed handles by `data-position`.
- c1a9a86: Page Up and Page Down move a Listbox's focus ten options and stop at its ends. A Listbox with `bindScrollPicker` still pages by what fits in view.
- bf17e93: Listbox takes `virtualFocus` to keep focus on the list itself. Arrow keys, Home, End and typing move a highlight, the list points at it with `aria-activedescendant`, and a press chooses an option without moving focus.
- 91bea17: An exit animation reads an empty duration as none, and async options read a loader that resolves to nothing as no items, instead of staying `loading`.
- 1a04e0d: Select takes `virtualFocus` to keep focus on the trigger while the list is open, as on a native select. Arrow keys, Home, End and typing move the highlight, the trigger points at it with `aria-activedescendant`, and Tab closes the list and moves on.
- 610e965: Token Input keeps text typed into a server-rendered editor before the page's script runs, and React no longer reports a hydration mismatch for it.

## 0.1.0-beta.8

### Patch Changes

- 6d7fcf1: An agent's `setValue` or `clear` that takes a `data-agent-confirm` item out of a value now needs a person, as adding that item does. Before, dropping a marked selection went through without asking. A step that touches several marks, like replacing one marked option with another, shows `allow` every mark's text, joined by semicolons, instead of only the first.
- 87f4ece: An agent can't choose a combobox's empty-query suggestion that the open list doesn't show, like one a query hides, since its marks can't be read. A marked option that mounts a moment after the list opens is waited for, so its confirm is still asked.
- 90a50f2: An agent can remove one file from a file input by its name or its item's value, like `removeFile("a.pdf")`. A name that matches no file fails the step and lists the files, and the file input lists its files to agents by name.
- f8a1e01: An agent's `run` on a Command takes one command, by its value or label. A list or an object is refused, so it can't reach a command other than the one whose marks were read.
- 2aabc99: A File Input inside `data-agent-secret` no longer shows its file names to an agent, in `snapshot`, `query` or a step's errors.
- 005c6eb: The agent snapshot leaves out a closed Tooltip whose trigger is a listed component, since its text is already that component's label. In web components, a dialog or menu trigger around a `<ui-button>` binds the button inside it, so a press by its label reaches it.
- dd4c683: An element that animates out keeps an `inert` its owner writes during the exit, and gets back one it had before, so a closed panel kept mounted with `inert` stays out of the Tab order.
- b7a82a2: Async options take `minLength`: text shorter than it, trimmed, loads nothing, cancels a load in flight and clears the items, so a server search waits for a few characters.
- 43ee542: An Autocomplete's `onValueChange` details carry `item`, the chosen suggestion's `value` and `label`, when a suggestion is chosen, so two suggestions with the same label can be told apart. The new `AutocompleteValueChangeDetails` type describes them.
- 3ecb591: `checkPattern` passes a native range input as a slider and native radios as a radio group: the testing kit's keys now move them the way a browser does, right to left too.
- a93c6e6: Combobox's `autoHighlight` takes `"selected"`: opening the list highlights the selected item, so the arrow keys move on from it, and highlights nothing when none is selected. While typing, it highlights the first match, like `true`.
- cf6c86f: Agents can run a Command's command with the `run` action, by its label or value, as Enter would. With no command it runs the highlighted one, whose marks it reads first. A disabled command is refused, and so is one the query or page hides, since its `data-agent-confirm` isn't in the page to read.
- 02938b8: A form reset leaves a controlled control with no default value alone, instead of returning it to the value it mounted with.
- 4c25b93: Enter submits a form with no submit button from a Date Input or Time Input segment, or from the form's one text field beside them, like it does next to a native date input.
- 1685a50: After a press on a modal popup's backdrop closes it, Space or Enter on the trigger opens it again the first time. The press's own click is still kept from the page.
- 22db74d: File Input's `validate` gets a second argument, `{ accepted }`, with the files of the same choice, drop or paste accepted before this one, so it can catch a duplicate within one batch.
- 1db765a: Tab and Shift+Tab from inside an iframe that is the last or first control of a modal Dialog, or another focus-trapping popup, now wrap around the popup. Before, focus left the page, or moved to the page behind a dialog that traps focus without making the page inert.
- e07158c: A Dialog, or another popup that keeps focus inside, now wraps Tab around a first or last control inside an open shadow root, and focuses such a control first when it comes first.
- e6604c8: `createGridFocus` finds a cell by the row and column its part last rendered with, not the ones it had when it bound. A keyed cell that a sort or a filter moves to another row, keeping its element, is now reached there by the arrow keys in every adapter. A drag selection from `createCellRange` finds the cell under the pointer the same way.
- 01de054: `onHighlight` runs with `null` when the highlighted item leaves the list, like when it's filtered out or the items are replaced, so it matches what the list shows.
- 28f70b2: A Popover or Hover Card the pointer opened closes when another one opens on hover, unless the new one is inside it, so hover popups no longer pile up when a trigger sits between another trigger and its popup.
- 433b696: `createInputHistory` takes `getEntryKey`, so entries made again from the same messages, and a new message arriving mid-recall, keep the entry brought back in place instead of starting over.
- 47c82a0: A popup that isn't measured yet no longer counts as fitting inside its anchor, so it keeps the browser's own anchor placement when its options change.
- 22e84b7: A Combobox, Autocomplete or Command list with no label part is named the way its input is (its `aria-label`, its own `aria-labelledby` or a `<label>`), not by the text typed in the input.
- 08027a8: PageDown and PageUp stop at the ends of a Combobox, Autocomplete or Command list instead of wrapping around.
- fafaeef: A Select or Combobox `maxLabels` text with the default "N more" joins its labels in English, so a page in another language no longer shows "Apple, Banana y 2 more".
- 5724068: A nested dialog or popup shown in the same commit as the one around it, like two nested dialogs mounted open or shown again by `<Activity>`, now opens above it and nests under it, so one Escape closes only the nested one.
- b67d81d: A Number Input reads back long unit and currency names in every plural form, like Russian "50 километров", and values some locales write as a word alone, like Arabic "يومان" for 2 days, which now show their minus sign when negative. It reads its text with the decimals it shows, and `formatNumberRange` writes both ends whole when both are negative.
- 616434e: A controlled OTP Input keeps the caret where a character was deleted or typed mid-code. Before, it jumped to the end once the owner passed the value back.
- 7e2ebe9: Pagination takes `disabled`: every page and step then does what a step at its end does (`aria-disabled`, `data-disabled`, no `href`, presses ignored), and the root gets `data-disabled`. A controller still changes the page.
- 2651c03: A Collapsible or Accordion panel that mounts open finishes its keyframes in the frame before the first paint, instead of reading its animations while the framework commits, which forced style for everything the commit changed.
- a434feb: `parseDate`, and so a Date Picker and Date Input, reads dates typed with a month name in more locales: in the long date's order (Swedish "16 oktober 2026"), with combining marks (Thai, Hindi), and with names that hold a space, an apostrophe, a number or a prefix (Irish, Catalan, Vietnamese, Hebrew), and a weekday's words (Danish "fredag den"). A locale whose numeric dates go year, day, month reads "2026-05-01" in its own order, and a date typed with the short date's separator reads in the short date's order.
- 839b44f: A popup with room on neither side of an anchor at least its own size, like a context menu opened with Shift+F10 on an area that fills the viewport, now opens on screen inside the anchor instead of past the viewport's edge.
- f29cbc4: Popover, Dialog, Drawer, Select and Date Picker handle Escape on their content, before it bubbles, so an ancestor's keydown listener sees `defaultPrevented` instead of acting on the same Escape. A field inside the popup can still handle Escape first and keep it open.
- 07fc806: A popup leaves the text unselected in a field whose own popup is open, like a combobox's input in its sheet, so typing there goes on where it was.
- af0d846: A popup that opens with focus on a text field that already holds a value selects its text, the way Tab does, so typing replaces it.
- 48f0310: Popups placed against an anchor now sit on the device's pixel grid, so text inside them renders the same each time, even when the anchor sits between pixels.
- 33c3c52: A primitive is assignable to `Primitive` under `exactOptionalPropertyTypes`: its `options` metadata may be `undefined`.
- 583c445: Escape during a resizable drag puts the panels back where they started, with no `onLayoutCommit`.
- 2e33e6f: Scroll Area takes its first measurement in its resize observer's first call, once the frame has laid it out, instead of in a microtask that forced style and layout of the new content, and registers its frame variables ahead of time instead of as the root binds.
- c8bb0c5: A modal popup no longer writes `--scrollbar-width` on `<html>` when the page has no scrollbar gutter, as with overlay scrollbars or a page that doesn't scroll. Closing one no longer restyles the whole page a second time for a value that was `0px`. Read it as `var(--scrollbar-width, 0px)`.
- 13a1ae4: Segmented Control's indicator gets `data-activation-direction`, like Tabs' indicator: `"none"` on its first placement, so a transition can skip it, then which way the checked item moved.
- 0295516: A closed React or Vue Select shows its selected item's current label when that label changes, instead of the one it first learned.
- 7e5834f: The hidden field a Select, Combobox or Listbox renders for its form is now a `<textarea>`, so Enter in the form's one text field submits a form without a submit button, like it does next to a native `<select>`.
- a1acd16: Select, Combobox and Listbox with `multiple` infer an inline list of objects as a list of that object, not of the object or a list. A single select whose one value is an inline list now needs its type, like `Select<Item[]>`.
- 1d21bee: `createSelection` returns `setAnchor(key)`, which starts the next Shift range at `key` without changing the selection, for lists where arrow keys move focus without selecting. `null` clears the anchor.
- f9c6473: Shortcuts take `repeat: true` to keep running while the keys are held, like `j` moving down a list. Without it, a shortcut still runs once per press.
- 901e49d: Uncontrolled Tabs keep their `defaultValue` selected while that tab's server markup waits for its boundary to hydrate, instead of selecting the first tab beside it, so streaming no longer shows two selected tabs or a hydration warning.
- b013fba: `@ui-sdk/core/testing` exports `settle`, which waits for what a component schedules after a render or an event, like a tooltip's name or focus moving into a menu. Framework tests can now wait the way `mount`'s `view.settle()` does.
- a979579: A Select or Combobox value with `maxLabels` and `getMoreLabel` joins its labels in English until the trigger or input binds, then in the page's language, so the server's markup matches the first client render.
- fce61f5: In `web.css`, a File Input drop zone's trigger has the same space above it in Web Components as in the other frameworks.
- 7259be5: `web.css` control edges and focused edges reach 3:1 against the page in light and dark: `--ui-input` and `--ui-ring-border` are darker in light and lighter in dark.

## 0.1.0-beta.7

### Patch Changes

- b6db62a: An agent's choice in a closed Select or Combobox now reads the option it chooses even when the option renders only while the list is open: the list opens for a moment, so a `data-agent-confirm` mark on that option asks a person first. With `items` or `emptyItems` data, the option was chosen without asking.
- c52e8ad: The Calendar and Date Picker year select labels a year below 100 as that year, not as 19xx.
- dec3e40: A click on a native label for a Combobox input, like a Field label, focuses the input and leaves the list closed, as a Select's label does. It opened the list.
- 54b7c8d: A Control-click on macOS opens a context menu at the pointer, like a right-click. It used to open as if from the keyboard, anchored to the whole area with its first item focused.
- 938e5e2: A Drawer on a touch screen puts a scroll area's own inline `overflow-y` back at its largest snap point and when it closes. It used to remove it, so a list scrolled by an inline style couldn't scroll.
- e154ead: In server-rendered HTML, the control of a Field marked `invalid` now names its first shown error in `aria-describedby`, including a `FieldError` with `match`. Every error shown at once keeps an id of its own.
- 3fbd191: With a `NavigationMenuViewport`, Tab from the last item past an open panel leaves the navigation, and the panel closes. It used to go back into the panel, so Tab could never leave.
- 5a356dc: Number Input's default small step (a tenth of `step`) no longer carries floating point noise, so Alt+ArrowUp with `step: 0.7` from 1 gives 1.05, not 1.0499999999999998.
- 76f3585: A touch drag that starts in a Resizable handle's touch hit area but beside the handle resizes and no longer scrolls the page. It used to scroll and stop after a few pixels.
- a14961e: Server-rendered HTML now names and links the parts that render after the one pointing at them: an open Collapsible's trigger has `aria-controls`, a Progress or Meter with a label has `aria-labelledby`, and a Timeline item is named by its title. Once the component binds, a part that isn't in the page is dropped again.
- 25ac95a: Tabs select the `defaultValue` tab when it binds after the others, like a tab inside Suspense or `React.lazy`. The first tab stands in until it does, unless someone picks another tab first.
- 250c9bb: A Tree builds its collection once for each new `items` or `paths` array. While a new array rendered, it rebuilt the collection several times, which slowed a reorder in a large tree.
- 217fc40: Text committed through an input method after a trigger character, like Japanese after `@`, filters a Trigger Menu. It used to leave the list unfiltered, so Enter inserted the highlighted item.
- a36290a: In React, Combobox, Autocomplete, Command, Number Input, Date Picker and Color Picker inputs keep text typed before hydration, and take it as typing when they hydrate. A field that already lost focus settles the text as a blur would.

## 0.1.0-beta.6

### Patch Changes

- 7cfedda: An agent's `setValue` is now refused on a Combobox or Select that renders its own items and shows none once open, as it already was for one whose `items` data is empty. A Combobox with `allowCustomValue` still takes the text.
- 2087c1e: The agent's `snapshot()` leaves out a toast region that holds no toasts. It lists the region once a toast is in it.
- 6531579: An Input inside an InputGroup is one component in the agent snapshot. The group was listed as a second input with only `clear`, so a step that named the field by its label was refused as ambiguous.
- 6776fc2: The agent names a component by a part of its own before its one item, as it already did with more than one. Tabs with a single tab took that tab's text as their label, where they're named by their list.
- b003f2a: The agent lists `press` for a Button rendered as a link.
- 85ff859: An agent's `press` by label works on a Button that opens a tooltip, a menu or a dialog. The press is on the Button, and a press with the text of a button inside the one popup it opens is on that popup.
- 0e80ddb: The agent now lists a toast's action and close as buttons, and presses them by their text.
- 83c1863: `checkPattern(el, "listbox")` passes the open list of a select: a list a combobox opens is reached from the combobox, so it needs no tab stop of its own, and the check no longer chooses an option there.
- 203f75c: `checkPattern` now leaves out elements hidden from screen readers, like the hidden native inputs a Radio Group or a Checkbox Group renders for forms, so those groups pass their patterns.
- 0406bb1: `checkPattern` passes read-only controls: a switch or checkbox with `aria-readonly="true"` is checked to keep its state on Space, and a read-only slider or radio group is no longer asked to change.
- a63834d: `checkPattern(el, "dialog")` passes a dialog that only traps focus, like a popover with `modal="trap-focus"`: it asks for `aria-modal="true"` when the page behind the dialog is inert, and no longer when Tab stays inside while the page stays usable.
- 4a4cfb0: Typing inside the label a Combobox shows for its value keeps the caret where it is. The first edit after a choice moved it to the end.

  A text field whose value core writes, like the Combobox input and the Password Input, is written only when its value changes. So an edit the owner of a controlled value ignores, without changing the value, stays in the field instead of being replaced by the same value.

- 9525c67: A combobox with `multiple` and `allowCustomValue` now adds the typed text on Enter while its list is kept closed.
- 7709e0c: A Date Picker with a controlled `value` now turns its calendar to a date set with `controller.setValue()`, as an uncontrolled one does.
- dfc8eae: A Drawer or Dialog opened through a controlled `open` on a phone no longer gets a `--keyboard-inset` with no keyboard open. A read taken before it rendered that shows a covered strip is measured again.
- 9fa96f9: An enter transition on something inside a part, like the path of a Checkbox indicator's icon, now starts from its `data-starting-style` pose. It used to run backwards first.
- 1a703c3: `formatFileSize` now writes sizes under 1 kB with the unit in full, like "70 bytes", where it read "70 byte".
- f64c466: `createInputHistory` leaves ArrowUp and ArrowDown to a Trigger Menu open on a textarea. It only looked for `aria-expanded`, which a textarea can't carry, so the keys brought back an earlier message while the menu was open.
- e844918: Date Input and Time Input take digits committed through an input method, and Number Input, Date Input, Time Input and Date Picker read full-width digits.
- fc6ced5: `keepFocus` moves focus to its element when focus sits on an element that was disabled or made inert, which Chrome leaves focused for a frame, or on an ancestor of the element, where Safari puts a clicked button's focus.
- c0373e4: TokenInput writes a value with a long run of backslashes without stalling the page, and `toLocale` reads a long tag in linear time.
- 2a961bc: A menu trigger rendered as something other than a button, like a badge, is now a button people can tab to.
- c705ecf: A number input with `wheel` leaves its value alone when the page canceled the wheel event, as it does for a canceled key or press.
- 0e71042: A NumberInput with a controlled `value` now commits the value that Enter or blur clamped or snapped it to. `onValueCommit` got the value from before, or didn't run.
- 33ce1e0: A NumberInput step now keeps its value when `onValueChange` moves focus out of the field. The blur asked for the old value again, which dropped the step.
- 7695b23: A Password Input removed from the page or hidden while its field has focus no longer throws from the blur that follows.
- e1ccd55: A popup whose exit has nothing to animate, like one under reduced motion, no longer keeps its closed content in memory until it opens again.
- 81488c4: A popup that mounted open, like a dialog a menu item opens, returns focus to what had it when it closes. One removed from the page while open, like a dialog rendered only while it's open, returns focus to what opened it, where focus used to fall to the page.
- 79d482c: A popup opened from a contenteditable, like a link popover in an editor, returns focus with the caret where it was. Focus alone put it back at the start.
- aa4b725: A form reset returns a disabled Select, Combobox or Listbox to its default value, like a native control.
- 6efa592: A `bindScrollPicker` wheel whose value is set from outside, like a controlled Listbox or an agent's `setValue`, moves focus from the old option to the new one when focus was on the wheel. A Drawer settling around the wheel no longer scrolls it back to the old option.
- 1885f8c: `bindScrollPicker` now centers and picks the right option when a transform scales the list, like a popup that scales in as it opens, and when it was bound while the list was hidden.
- 6f4f9cf: Select's open list takes its trigger's name when the trigger is named by `aria-label`, a label element or a Field, where it was named after the selected value.
- 605d49f: `createSelection` keeps its Shift anchor when a controlled value comes back with the same keys in another order.
- 740fe4c: A select that opens as a sheet keeps its content hidden until the sheet has loaded, so it no longer shows in the page for a moment on a slow connection.
- 11edd0a: A sheet no longer throws as it settles in a browser without `linear()` easing, like Safari before 17.2. It plays the same spring as a keyframe per frame there.
- a108b05: A drag on a Slider, a ColorPicker area or another part with its own drag inside a Drawer or a sheet no longer moves the sheet.
- 243bdbf: A sheet whose content resizes while it is still opening keeps moving to its new size. In Chrome and Safari, a resize during the opening frames threw a `TypeError` from the sheet's effects.
- f6bb2a7: A popup opened by a key pressed away from its trigger returns focus to where it was opened from when it closes, not to the trigger. A Dialog trigger's `shortcut` pressed in a field returns focus to the field, and a Date Picker opened with Alt+ArrowDown in its input returns focus to the input.
- ab22cc4: Slider's `onValueChange` and `onValueCommit` type their value as the slider's own value type, `number` or `number[]`, where it was `number | (number[] & number)`.
- 57e3d0b: `createStickToBottom` keeps the rows in view still while not following when rows above them are removed, added or resized, like a log that drops its oldest lines. Content that arrives below while rows go above now counts as unseen.
- ee3d64a: Tabs' indicator animates its first move after mount when styles skip its transitions while `data-activation-direction="none"`.
- 7d93609: A toast with no layout, like one in a region under a hidden ancestor, has no height to measure. `--toast-height`, `--toast-offset`, `--toast-front-height` and `--toast-stack-height` now stay unset for it rather than reading `NaNpx`, and they're set once the toast is laid out.
- 94d414e: `web.css` keeps the Date Picker's trigger and clear button inside the end of the input. They sat on a row of their own below it.
- c8999f6: `web.css` no longer draws the default focus ring on parts that turn it off. A focused Tree branch outlined everything inside it, and the Command input showed a ring around its field.
- 9f2eb57: A window blur that closes a popup no longer logs a development warning in Chrome, or throws in strict mode. Chrome sends it as a plain `Event`.

## 0.1.0-beta.5

### Patch Changes

- 75c3588: An agent's `setValue` on a Combobox now refuses a value that isn't one of its items, as a Select does, unless the Combobox has `allowCustomValue`.
- 452f851: An agent can no longer change a read-only `Input` or `Textarea`. Its snapshot shows `disabled: true` with no actions, and `required: true` for a required one.
- 2b4ed26: An agent's `setValue` now refuses numeric text with grouped digits, like `"1,499.5"`, which used to set `1`. One value or label for a component that holds a list, like a multiple Select or a Checkbox Group, now sets a list of one.
- 8228013: A Calendar or Date Picker's `setValue` given text that isn't a date, or a range with one end, now returns `false` and keeps the value. It no longer clears the selection.
- 7bb89c2: A drag with a `threshold`, like `createReorder`'s and `createTransfer`'s, now captures the pointer once the pointer passes it. A press that lifts first clicks what was pressed, like a handle or a button inside the item, and no longer the item. Focus on an element inside a moved item, like its drag handle, now follows the item when a framework renders it as a new element in another list.

## 0.1.0-beta.4

### Patch Changes

- 4e529d2: An agent's `press` takes a button's own text, like `press "Save"` on a Save button.

## 0.1.0-beta.3

### Patch Changes

- a6dc4e0: A step marked `data-agent-confirm` that `registerTools`' `allow` refuses now fails with `The app refused …`. It no longer reports that the person said no.
- 220c1a0: A Select, Combobox or Listbox no longer throws when the browser restores a value that isn't the list of keys it saved, like a number. It selects nothing.
- adc59ce: `registerTools` marks `act` with `consequentialHint` and ends a step that is waiting on `allow` when the browser cancels its call. The bridge no longer keeps a hidden input's value after the input leaves the page.

## 0.1.0-beta.2

### Patch Changes

- d699609: A modal opened while another modal is open, like `confirm()` from a button inside a dialog, is no longer made inert by the one underneath, wherever its markup sits, wherever focus was and however soon after the other one it opened.
- c53df2f: When two cookies share a name, the preferences script now reads the same one as the server and the client, the first, so the value no longer changes after hydration.

## 0.1.0-beta.1

### Minor Changes

- Initial release
