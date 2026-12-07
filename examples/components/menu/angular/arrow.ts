import { Component } from "@angular/core"
import { useLog } from "../../../shared/angular/log"
import {
  Menu,
  MenuArrow,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/angular/menu"

@Component({
  imports: [Menu, MenuArrow, MenuContent, MenuItem, MenuTrigger],
  template: `
    <ng-container uiMenu (action)="log('Chose ' + $event.value)">
      <button uiMenuTrigger>Share</button>
      <div *uiMenuContent="{ sideOffset: 10 }">
        <div uiMenuArrow></div>
        <div uiMenuItem value="copy">Copy link</div>
        <div uiMenuItem value="email">Send by email</div>
        <div uiMenuItem value="embed">Embed</div>
      </div>
    </ng-container>
  `,
})
class Example {
  readonly log = useLog()
}

export { Example }
