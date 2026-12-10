<script setup lang="ts">
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPanel,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
  createStepperController,
} from "@ui-sdk/vue/stepper"
import { ref } from "vue"
import { stepperFixture as f, stepperOptions } from "tests/fixtures/stepper.ts"

const controller = createStepperController()
const { options, completed, disabled } = stepperOptions()
const changes = ref<string[]>([])
</script>

<template>
  <div class="fixture">
    <button>Before</button>
    <Stepper
      class="stepper"
      :aria-label="f.label"
      :controller="controller"
      v-bind="options"
      @value-change="
        (value, details) => changes.push(`${value}:${details.reason}`)
      "
    >
      <StepperList>
        <StepperItem
          v-for="(step, index) in f.steps"
          :key="step.value"
          :value="step.value"
          :completed="completed.includes(step.value)"
          :disabled="disabled.includes(step.value)"
        >
          <StepperTrigger>
            <StepperIndicator>{{ index + 1 }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ step.title }}</StepperTitle>
          <StepperDescription>{{ step.description }}</StepperDescription>
          <StepperSeparator v-if="index < f.steps.length - 1" />
        </StepperItem>
      </StepperList>
      <StepperPanel
        v-for="step in f.steps"
        :key="step.value"
        :value="step.value"
      >
        {{ step.title }} form
      </StepperPanel>
      <StepperPrevious>Back</StepperPrevious>
      <StepperNext>Next</StepperNext>
    </Stepper>
    <button>After</button>
    <button @click="controller.setValue('review')">Go to Review</button>
    <output data-testid="changes">{{ changes.join(" ") }}</output>
  </div>
</template>
