<script setup lang="ts">
import {
  CalculatorIcon,
  CalendarIcon,
  CreditCardIcon,
  SearchIcon,
  SettingsIcon,
  SmileIcon,
  UserIcon,
} from "@lucide/vue"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandList,
} from "@ui-sdk/vue/command"
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/vue/popover"
import { ref } from "vue"
import { useLog } from "../../../shared/vue/log"

const commands = [
  { value: "calendar", label: "Calendar", icon: CalendarIcon },
  { value: "emoji", label: "Search Emoji", icon: SmileIcon },
  {
    value: "calculator",
    label: "Calculator",
    icon: CalculatorIcon,
    disabled: true,
  },
  { value: "profile", label: "Profile", icon: UserIcon },
  { value: "billing", label: "Billing", icon: CreditCardIcon },
  { value: "settings", label: "Settings", icon: SettingsIcon },
]

const open = ref(false)
const log = useLog()

function onAction(value: string) {
  log(`Ran ${value}`)
  open.value = false
}
</script>

<template>
  <div data-slot="stack">
    <Popover v-model:open="open">
      <PopoverTrigger>Actions</PopoverTrigger>
      <PopoverContent>
        <Command @action="onAction">
          <div data-slot="row">
            <SearchIcon aria-hidden="true" />
            <CommandInput
              aria-label="Search actions"
              placeholder="Search actions…"
            />
          </div>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandList>
            <CommandGroup>
              <CommandGroupLabel>Suggestions</CommandGroupLabel>
              <CommandItem
                v-for="item in commands"
                :key="item.value"
                :value="item.value"
                :disabled="item.disabled"
              >
                <CommandItemIcon>
                  <component :is="item.icon" />
                </CommandItemIcon>
                {{ item.label }}
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  </div>
</template>
