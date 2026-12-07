<script setup lang="ts">
import {
  Menu,
  MenuArrow,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@ui-sdk/vue/menu"
import { useLog } from "../../../shared/vue/log"

const log = useLog()
</script>

<template>
  <Menu @action="(value) => log(`Chose ${value}`)">
    <MenuTrigger>Share</MenuTrigger>
    <MenuContent :side-offset="10">
      <MenuArrow />
      <MenuItem value="copy">Copy link</MenuItem>
      <MenuItem value="email">Send by email</MenuItem>
      <MenuItem value="embed">Embed</MenuItem>
    </MenuContent>
  </Menu>
</template>
