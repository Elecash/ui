import type * as React from "react"
import { Input } from "../src/input"
import { PasswordInput, PasswordInputControl } from "../src/password-input"
import { Textarea } from "../src/textarea"

declare const readSelection: (
  event: React.SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>
) => void

// No option takes the name, so a text field hears its native `select` event.
;<Input onSelect={readSelection} />
;<Textarea onSelect={readSelection} />
;<PasswordInput>
  <PasswordInputControl onSelect={readSelection} />
</PasswordInput>
