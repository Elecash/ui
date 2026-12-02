import * as React from "react"
import {
  announce,
  createPopup,
  definePrimitive,
  popupBackdrop,
  popupClose,
  popupContent,
  popupDescription,
  popupState,
  popupTitle,
  popupTrigger,
  type ChangeDetails,
} from "@ui-sdk/core"
import { dialogPreset } from "@ui-sdk/core/dialog"
import { Button } from "@ui-sdk/react/button"
import { Input } from "@ui-sdk/react/input"
import { createParts } from "@ui-sdk/react/primitive"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import { CheckIcon, ChevronDownIcon, FileTextIcon } from "lucide-react"
import { useLog } from "../../shared/react/log"

type Person = { name: string; email: string; access: string }

const link = "https://example.com/d/spring-launch"

const owner = { name: "Maya", email: "maya@example.com" }

const invited: Person[] = [
  { name: "Sam", email: "sam@example.com", access: "edit" },
  { name: "Priya", email: "priya@example.com", access: "view" },
]

const accessLevels = [
  { value: "edit", label: "Can edit" },
  { value: "comment", label: "Can comment" },
  { value: "view", label: "Can view" },
]

type DocShareOptions = {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, details: ChangeDetails<string>) => void
  dismissible?: boolean
  onDismissAttempt?: (details: { reason: string }) => void
}

const docShare = definePrimitive({
  name: "doc-share",
  options: {
    defaultOpen: "boolean",
    onOpenChange: "callback",
    dismissible: "boolean",
    onDismissAttempt: "callback",
  },
  state: (options: DocShareOptions) => popupState(options),
  api: (context) => createPopup(context, { preset: dialogPreset }),
  slots: (slot) => ({
    trigger: popupTrigger(slot),
    backdrop: popupBackdrop(slot),
    content: popupContent(slot),
    title: popupTitle(slot),
    description: popupDescription(slot),
    close: popupClose(slot),
  }),
})

const parts = createParts(docShare, {
  trigger: "button",
  backdrop: "div",
  content: "div",
  title: "h2",
  description: "p",
  close: "button",
})

const DocShare = parts.Root

const DocShareTrigger = parts.Trigger

const DocShareBackdrop = parts.Backdrop

const DocShareContent = parts.Content

const DocShareTitle = parts.Title

const DocShareDescription = parts.Description

const DocShareClose = parts.Close

function Example() {
  const [people, setPeople] = React.useState(invited)
  const [draft, setDraft] = React.useState("")
  const [hint, setHint] = React.useState("")
  const [copied, setCopied] = React.useState(false)
  const log = useLog()

  function invite(event: React.FormEvent) {
    event.preventDefault()
    const email = draft.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setHint("Enter an email address, like ana@example.com.")
      return
    }
    const name = email[0].toUpperCase() + email.slice(1, email.indexOf("@"))
    if (!people.some((person) => person.email === email)) {
      setPeople([...people, { name, email, access: "view" }])
    }
    setDraft("")
    setHint("")
    announce(`${name} can view the document.`)
  }

  return (
    <div data-slot="doc-share-doc">
      <DocShare
        dismissible={draft === ""}
        onDismissAttempt={() =>
          setHint("Invite this person or clear the address first.")
        }
        onOpenChange={(open: boolean, details: ChangeDetails<string>) => {
          log(`${open ? "Opened" : "Closed"} by ${details.reason}`)
          if (!open) {
            setDraft("")
            setHint("")
            setCopied(false)
          }
        }}
      >
        <div data-slot="doc-share-bar">
          <FileTextIcon aria-hidden="true" />
          <div data-slot="doc-share-name">
            <h3>Spring launch plan</h3>
            <span data-slot="hint">Edited 2 hours ago</span>
          </div>
          <span data-slot="doc-share-faces" aria-hidden="true">
            {[owner, ...people].slice(0, 3).map((person) => (
              <span key={person.email} data-slot="initials">
                {person.name[0]}
              </span>
            ))}
          </span>
          <DocShareTrigger render={<Button data-size="sm" />}>
            Share
          </DocShareTrigger>
        </div>
        <div data-slot="doc-share-page">
          <p>
            We open the spring collection in three cities on the first of April.
            Each store runs a tasting evening that week.
          </p>
          <p>
            Sam owns the store calendar and Priya the menus. Add notes under
            each city as plans firm up.
          </p>
        </div>
        <DocShareBackdrop />
        <DocShareContent>
          <DocShareTitle>Share “Spring launch plan”</DocShareTitle>
          <DocShareDescription>
            People you invite can open this document.
          </DocShareDescription>
          <form data-slot="doc-share-invite" noValidate onSubmit={invite}>
            <Input
              type="email"
              aria-label="Email address"
              placeholder="Add people by email"
              autoComplete="off"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value)
                setHint("")
              }}
            />
            <Button type="submit">Invite</Button>
          </form>
          <p data-slot="doc-share-hint" role="status">
            {hint}
          </p>
          <ul data-slot="doc-share-people" aria-label="People with access">
            <li>
              <span data-slot="initials" aria-hidden="true">
                {owner.name[0]}
              </span>
              <span data-slot="doc-share-person">
                <span>{owner.name}</span>
                <span data-slot="hint">{owner.email}</span>
              </span>
              <span data-slot="hint">Owner</span>
            </li>
            {people.map((person) => (
              <li key={person.email}>
                <span data-slot="initials" aria-hidden="true">
                  {person.name[0]}
                </span>
                <span data-slot="doc-share-person">
                  <span>{person.name}</span>
                  <span data-slot="hint">{person.email}</span>
                </span>
                <Select
                  items={accessLevels}
                  defaultValue={person.access}
                  onValueChange={(access: string | null) =>
                    log(`${person.name}: ${access}`)
                  }
                >
                  <SelectTrigger
                    data-size="sm"
                    aria-label={`Access for ${person.name}`}
                  >
                    <SelectValue />
                    <ChevronDownIcon />
                  </SelectTrigger>
                  <SelectContent>
                    {accessLevels.map((level) => (
                      <SelectItem key={level.value} value={level.value}>
                        {level.label}
                        <SelectItemIndicator>
                          <CheckIcon />
                        </SelectItemIndicator>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </li>
            ))}
          </ul>
          <div data-slot="doc-share-actions">
            <Button
              data-variant="ghost"
              onClick={() =>
                navigator.clipboard.writeText(link).then(
                  () => setCopied(true),
                  () => log("The browser blocked copying the link")
                )
              }
            >
              {copied ? "Link Copied" : "Copy Link"}
            </Button>
            <DocShareClose render={<Button data-variant="solid" />}>
              Done
            </DocShareClose>
          </div>
        </DocShareContent>
      </DocShare>
    </div>
  )
}

export {
  docShare,
  DocShare,
  DocShareBackdrop,
  DocShareClose,
  DocShareContent,
  DocShareDescription,
  type DocShareOptions,
  DocShareTitle,
  DocShareTrigger,
  Example,
}
