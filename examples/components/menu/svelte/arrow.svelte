<script lang="ts">
  import {
    Menu,
    MenuArrow,
    MenuContent,
    MenuItem,
    MenuTrigger,
  } from "@ui-sdk/svelte/menu"
  import { useLog } from "../../../shared/svelte/log"

  const log = useLog()
</script>

<Menu onAction={(value) => log(`Chose ${value}`)}>
  <MenuTrigger>Share</MenuTrigger>
  <MenuContent sideOffset={10}>
    <MenuArrow />
    <MenuItem value="copy">Copy link</MenuItem>
    <MenuItem value="email">Send by email</MenuItem>
    <MenuItem value="embed">Embed</MenuItem>
  </MenuContent>
</Menu>
