<script setup lang="ts">
import {
  Select,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/vue/select"
import { styledContentFixture as f } from "tests/fixtures/styled-content.ts"
import StyledSelectContent from "./StyledSelectContent.vue"
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <Select :items="f.items" default-open>
      <SelectLabel>{{ f.label }}</SelectLabel>
      <SelectTrigger><SelectValue /></SelectTrigger>
      <StyledSelectContent />
    </Select>
  </div>
</template>
