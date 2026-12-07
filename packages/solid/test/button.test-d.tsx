// Compiled by `pnpm typecheck`, never run. Each `@ts-expect-error` fails the
// build if its line stops being an error.
import type { JSX } from "@solidjs/web"
import { Button, type ButtonProps } from "../src/button"

declare const onButtonClick: JSX.EventHandler<HTMLButtonElement, MouseEvent>
declare const onAnyClick: JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent>

// A handler typed for a <button>, like one passed down from a wrapper's props, fits.
const typed = <Button onClick={onButtonClick}>Save</Button>
const passedDown = <Button onClick={onAnyClick}>Save</Button>
const wrongEvent = (
  // @ts-expect-error A press is a mouse event, not a keyboard one.
  <Button onClick={(event: KeyboardEvent) => event.key}>Save</Button>
)

// A wrapper names the props by the entry's own type.
function SaveButton(props: ButtonProps) {
  return <Button {...props}>Save</Button>
}
const wrapped = (
  <SaveButton disabled render={(props) => <a {...props} href="/save" />} />
)
const wrongProp = (
  // @ts-expect-error A wrapper's props are Button's.
  <SaveButton pressed />
)

export { passedDown, typed, wrapped, wrongEvent, wrongProp }
