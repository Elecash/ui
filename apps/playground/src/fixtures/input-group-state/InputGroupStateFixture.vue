<script setup lang="ts">
import { Input, InputGroup } from "@ui-sdk/vue/input"
import { ref } from "vue"

const value = ref("")
// ?stop stops each keystroke at the input, as an app might.
const stop = new URLSearchParams(location.search).has("stop")
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <InputGroup v-slot="{ state }">
      <Input
        aria-label="Name"
        :value="value"
        :class="state.filled ? 'filled' : 'empty'"
        @value-change="value = $event"
        @input="stop && $event.stopPropagation()"
      />
    </InputGroup>
    <output>{{ value }}</output>
  </div>
</template>
