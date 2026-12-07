// Compiled by `pnpm typecheck`, never run. Each `@ts-expect-error` fails the
// build if its line stops being an error.
import { Button, type ButtonProps } from "../src/button"

// A wrapper names the props by the entry's own type.
function SaveButton(props: ButtonProps) {
  return <Button {...props}>Save</Button>
}
const wrapped = <SaveButton disabled render={<a href="/save" />} />
const wrongProp = (
  // @ts-expect-error A wrapper's props are Button's.
  <SaveButton pressed />
)

export { wrapped, wrongProp }
