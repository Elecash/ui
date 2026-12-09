<script setup lang="ts">
import {
  Tabs,
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
} from "@ui-sdk/vue/tabs"
import { ref } from "vue"
import { perfItems, perfSize } from "tests/fixtures/perf.ts"

// N tab lists with an indicator each, like a settings page of cards. They
// mount together when "Mount" is pressed, so a gate can count that work.
const lists = perfItems(perfSize())
const tabs = perfItems(3)
const mounted = ref(false)
</script>

<template>
  <div class="fixture" style="flex-direction: column; align-items: start">
    <button>Before</button>
    <button @click="mounted = true">Mount</button>
    <Tabs
      v-for="list in mounted ? lists : []"
      :key="list.value"
      class="tabs"
      :default-value="tabs[0].value"
    >
      <TabsList class="tablist" :aria-label="list.label">
        <TabsTab
          v-for="tab in tabs"
          :key="tab.value"
          class="tab"
          :value="tab.value"
        >
          {{ tab.label }}
        </TabsTab>
        <TabsIndicator class="indicator" />
      </TabsList>
      <TabsPanel
        v-for="tab in tabs"
        :key="tab.value"
        class="panel"
        :value="tab.value"
      >
        {{ list.label }} {{ tab.label }} content.
      </TabsPanel>
    </Tabs>
    <button>After</button>
  </div>
</template>
