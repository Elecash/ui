import * as React from "react"
import {
  createPopup,
  definePrimitive,
  popupArrow,
  popupClose,
  popupContent,
  popupDescription,
  popupState,
  popupTitle,
  popupTrigger,
  type ChangeDetails,
} from "@ui-sdk/core"
import { popoverPreset } from "@ui-sdk/core/popover"
import { createParts } from "@ui-sdk/react/primitive"
import { Switch, SwitchThumb } from "@ui-sdk/react/switch"
import { LayersIcon } from "lucide-react"
import { useLog } from "../../shared/react/log"

const user = { name: "Maya", email: "maya@example.com", initials: "M" }

const projects = [
  { name: "Spring launch", detail: "Edited today", color: "#7cc4f8" },
  { name: "Team handbook", detail: "Edited yesterday", color: "#f5c542" },
  { name: "Recipe app", detail: "Edited 3 days ago", color: "#8fd694" },
  { name: "Garden plans", detail: "Edited last week", color: "#f59bb5" },
]

const pages = ["Profile", "Settings", "Keyboard Shortcuts"]

type AccountOptions = {
  defaultOpen?: boolean
  onOpenChange?: (open: boolean, details: ChangeDetails<string>) => void
}

const account = definePrimitive({
  name: "account",
  options: { defaultOpen: "boolean", onOpenChange: "callback" },
  state: (options: AccountOptions) => popupState(options),
  api: (context) => createPopup(context, { preset: popoverPreset }),
  slots: (slot) => ({
    trigger: popupTrigger(slot),
    content: popupContent(slot),
    arrow: popupArrow(slot),
    title: popupTitle(slot),
    description: popupDescription(slot),
    close: popupClose(slot),
  }),
})

const parts = createParts(account, {
  trigger: "button",
  content: "div",
  arrow: "span",
  title: "p",
  description: "p",
  close: "button",
})

const Account = parts.Root

const AccountTrigger = parts.Trigger

const AccountContent = parts.Content

const AccountArrow = parts.Arrow

const AccountTitle = parts.Title

const AccountDescription = parts.Description

const AccountClose = parts.Close

function Example() {
  const [paused, setPaused] = React.useState(false)
  const log = useLog()
  return (
    <div data-slot="account-app">
      <header data-slot="account-header">
        <span data-slot="account-brand">
          <LayersIcon aria-hidden="true" />
          Workspace
        </span>
        <Account
          onOpenChange={(open: boolean, details: ChangeDetails<string>) =>
            log(`${open ? "Opened" : "Closed"} by ${details.reason}`)
          }
        >
          <AccountTrigger
            aria-label="Account"
            data-paused={paused ? "" : undefined}
          >
            {user.initials}
          </AccountTrigger>
          <AccountContent side="bottom" align="end" sideOffset={10}>
            <AccountArrow />
            <div data-slot="account-who">
              <span data-slot="initials" aria-hidden="true">
                {user.initials}
              </span>
              <div>
                <AccountTitle>{user.name}</AccountTitle>
                <AccountDescription>{user.email}</AccountDescription>
              </div>
            </div>
            <label data-slot="account-pause">
              Pause notifications
              <Switch checked={paused} onCheckedChange={setPaused}>
                <SwitchThumb />
              </Switch>
            </label>
            <div data-slot="account-pages">
              {pages.map((page) => (
                <AccountClose key={page} onClick={() => log(`Open ${page}`)}>
                  {page}
                </AccountClose>
              ))}
            </div>
            <AccountClose onClick={() => log("Sign out")}>
              Sign Out
            </AccountClose>
          </AccountContent>
        </Account>
      </header>
      <div data-slot="account-page">
        <h3>Projects</h3>
        <ul data-slot="account-projects">
          {projects.map((project) => (
            <li
              key={project.name}
              style={{ "--project": project.color } as React.CSSProperties}
            >
              <span>{project.name}</span>
              <span data-slot="hint">{project.detail}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export {
  account,
  Account,
  AccountArrow,
  AccountClose,
  AccountContent,
  AccountDescription,
  type AccountOptions,
  AccountTitle,
  AccountTrigger,
  Example,
}
