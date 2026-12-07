import { Component, signal } from "@angular/core"
import {
  LucideCalculator,
  LucideCalendar,
  LucideCreditCard,
  LucideDynamicIcon,
  LucideSearch,
  LucideSettings,
  LucideSmile,
  LucideUser,
} from "@lucide/angular"
import { useLog } from "../../../shared/angular/log"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandList,
} from "@ui-sdk/angular/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ui-sdk/angular/popover"

@Component({
  imports: [
    Command,
    CommandEmpty,
    CommandGroup,
    CommandGroupLabel,
    CommandInput,
    CommandItem,
    CommandItemIcon,
    CommandList,
    Popover,
    PopoverContent,
    PopoverTrigger,
    LucideDynamicIcon,
    LucideSearch,
  ],
  template: `
    <div data-slot="stack">
      <ng-container uiPopover [(open)]="open">
        <button uiPopoverTrigger>Actions</button>
        <div *uiPopoverContent>
          <div uiCommand (action)="onAction($event.value)">
            <div data-slot="row">
              <svg lucideSearch></svg>
              <input
                uiCommandInput
                aria-label="Search actions"
                placeholder="Search actions…"
              />
            </div>
            <div uiCommandEmpty>No results found.</div>
            <div uiCommandList>
              <div uiCommandGroup>
                <div uiCommandGroupLabel>Suggestions</div>
                @for (item of commands; track item.value) {
                  <div
                    uiCommandItem
                    [value]="item.value"
                    [disabled]="item.disabled"
                  >
                    <span uiCommandItemIcon>
                      <svg [lucideIcon]="item.icon"></svg>
                    </span>
                    {{ item.label }}
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
class Example {
  readonly commands = [
    { value: "calendar", label: "Calendar", icon: LucideCalendar },
    { value: "emoji", label: "Search Emoji", icon: LucideSmile },
    {
      value: "calculator",
      label: "Calculator",
      icon: LucideCalculator,
      disabled: true,
    },
    { value: "profile", label: "Profile", icon: LucideUser },
    { value: "billing", label: "Billing", icon: LucideCreditCard },
    { value: "settings", label: "Settings", icon: LucideSettings },
  ]

  readonly log = useLog()

  readonly open = signal(false)

  onAction(value: string) {
    this.log(`Ran ${value}`)
    this.open.set(false)
  }
}

export { Example }
