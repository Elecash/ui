import * as React from "react"
import {
  createPopup,
  definePrimitive,
  popupArrow,
  popupContent,
  popupDescription,
  popupState,
  popupTitle,
  popupTrigger,
} from "@ui-sdk/core"
import { hoverCardPreset } from "@ui-sdk/core/hover-card"
import { Button } from "@ui-sdk/react/button"
import { createParts } from "@ui-sdk/react/primitive"
import { ClockIcon, MapPinIcon } from "lucide-react"
import { useLog } from "../../shared/react/log"

type Person = {
  name: string
  role: string
  city: string
  hours: string
  color: string
}

const people: Record<string, Person> = {
  sam: {
    name: "Sam",
    role: "Events lead",
    city: "Lisbon",
    hours: "Online until 6 PM",
    color: "#7cc4f8",
  },
  priya: {
    name: "Priya",
    role: "Chef and menu planner",
    city: "Toronto",
    hours: "Away until Monday",
    color: "#f59bb5",
  },
  leo: {
    name: "Leo",
    role: "Finance",
    city: "Nairobi",
    hours: "Online now",
    color: "#8fd694",
  },
}

const activity = [
  {
    person: "sam",
    action: "moved",
    item: "Venue booking",
    to: "to Done",
    when: "10 min",
  },
  {
    person: "priya",
    action: "commented on",
    item: "Tasting menu",
    to: "",
    when: "1 hr",
  },
  { person: "leo", action: "updated", item: "Budget", to: "", when: "3 hr" },
  {
    person: "sam",
    action: "added",
    item: "Guest list",
    to: "to Doing",
    when: "Yesterday",
  },
]

type ProfileCardOptions = {
  defaultOpen?: boolean
  delay?: number
  closeDelay?: number
}

const profileCard = definePrimitive({
  name: "profile-card",
  options: { defaultOpen: "boolean", delay: "number", closeDelay: "number" },
  state: (options: ProfileCardOptions) => popupState(options),
  api: (context) => createPopup(context, { preset: hoverCardPreset }),
  slots: (slot) => ({
    trigger: popupTrigger(slot),
    content: popupContent(slot),
    arrow: popupArrow(slot),
    title: popupTitle(slot),
    description: popupDescription(slot),
  }),
})

const parts = createParts(profileCard, {
  trigger: "a",
  content: "div",
  arrow: "span",
  title: "p",
  description: "p",
})

const ProfileCard = parts.Root

const ProfileCardTrigger = parts.Trigger

const ProfileCardContent = parts.Content

const ProfileCardArrow = parts.Arrow

const ProfileCardTitle = parts.Title

const ProfileCardDescription = parts.Description

function Example() {
  const log = useLog()
  return (
    <ProfileCard delay={300} closeDelay={200}>
      <div data-slot="profile-card-feed">
        <h3>Recent activity</h3>
        <ul>
          {activity.map((entry) => {
            const person = people[entry.person]
            return (
              <li key={`${entry.person}-${entry.item}`}>
                <span
                  data-slot="initials"
                  aria-hidden="true"
                  style={{ "--person": person.color } as React.CSSProperties}
                >
                  {person.name[0]}
                </span>
                <p>
                  <ProfileCardTrigger
                    href={`https://example.com/people/${entry.person}`}
                    payload={person}
                    onClick={(event: React.MouseEvent) => {
                      event.preventDefault()
                      log(`Open ${person.name}'s profile`)
                    }}
                  >
                    {person.name}
                  </ProfileCardTrigger>{" "}
                  {entry.action} <strong>{entry.item}</strong> {entry.to}
                </p>
                <span data-slot="hint">{entry.when}</span>
              </li>
            )
          })}
        </ul>
      </div>
      <ProfileCardContent side="right" align="start" sideOffset={8}>
        {(state) => {
          const person = state.payload as Person | undefined
          return (
            person && (
              <>
                <ProfileCardArrow />
                <div data-slot="profile-card-head">
                  <span
                    data-slot="initials"
                    aria-hidden="true"
                    style={{ "--person": person.color } as React.CSSProperties}
                  >
                    {person.name[0]}
                  </span>
                  <div>
                    <ProfileCardTitle>{person.name}</ProfileCardTitle>
                    <ProfileCardDescription>
                      {person.role}
                    </ProfileCardDescription>
                  </div>
                </div>
                <ul data-slot="profile-card-facts">
                  <li>
                    <MapPinIcon aria-hidden="true" />
                    {person.city}
                  </li>
                  <li>
                    <ClockIcon aria-hidden="true" />
                    {person.hours}
                  </li>
                </ul>
                <Button
                  data-size="sm"
                  onClick={() => log(`Message ${person.name}`)}
                >
                  Send Message
                </Button>
              </>
            )
          )
        }}
      </ProfileCardContent>
    </ProfileCard>
  )
}

export {
  Example,
  type Person,
  profileCard,
  ProfileCard,
  ProfileCardArrow,
  ProfileCardContent,
  ProfileCardDescription,
  type ProfileCardOptions,
  ProfileCardTitle,
  ProfileCardTrigger,
}
