import type { JSX } from "@solidjs/web"
import { Input } from "../src/input"
import { PasswordInput, PasswordInputControl } from "../src/password-input"
import { Textarea } from "../src/textarea"

declare const readInputSelection: JSX.EventHandler<HTMLInputElement, Event>
declare const readTextareaSelection: JSX.EventHandler<
  HTMLTextAreaElement,
  Event
>

// No option takes the name, so a text field hears its native `select` event.
const input = <Input onSelect={readInputSelection} />
const textarea = <Textarea onSelect={readTextareaSelection} />
const password = (
  <PasswordInput>
    <PasswordInputControl onSelect={readInputSelection} />
  </PasswordInput>
)

export { input, password, textarea }
