<script setup lang="ts">
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/vue/tabs"
import {
  describeChange,
  tabsNumbersFixture,
} from "tests/fixtures/tabs-numbers.ts"
import { ref } from "vue"

const action = ref("")
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <Tabs
      class="tabs"
      :default-value="tabsNumbersFixture.defaultValue"
      @value-change="(value: number | null) => (action = describeChange(value))"
    >
      <TabsList class="tablist" :aria-label="tabsNumbersFixture.label">
        <TabsTab
          v-for="tab in tabsNumbersFixture.tabs"
          :key="tab.value"
          class="tab"
          :value="tab.value"
        >
          {{ tab.label }}
        </TabsTab>
      </TabsList>
      <TabsPanel
        v-for="tab in tabsNumbersFixture.tabs"
        :key="tab.value"
        class="panel"
        :value="tab.value"
      >
        {{ tab.content }}
      </TabsPanel>
    </Tabs>
    <output role="status" aria-label="Last action">{{ action }}</output>
  </div>
</template>
