import * as React from "react"
import {
  createColorScheme,
  createLocalStorage,
  definePrimitive,
  type ColorSchemeState,
  type ColorSchemeValue,
} from "@ui-sdk/core"
import { createParts } from "@ui-sdk/react/primitive"
import { Radio, RadioGroup, RadioIndicator } from "@ui-sdk/react/radio"

const choices: { value: ColorSchemeValue; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

const colorScheme = createColorScheme({
  storage: createLocalStorage("ui-sdk-app-color-scheme"),
})

type ThemeSettingsState = {
  colorScheme: ColorSchemeState
}

const themeSettings = definePrimitive({
  name: "theme-settings",
  state: (): ThemeSettingsState => ({
    colorScheme: colorScheme.initialState,
  }),
  api: () => ({}),
  slots: (slot) => ({
    root: slot<object, { colorScheme: ColorSchemeState }>({
      state: (state) => ({ colorScheme: state.colorScheme }),
      attrs: (state) => ({ "data-color-scheme": state.colorScheme.value }),
      bind: (_el, part) => colorScheme.follow(part.store, "colorScheme"),
    }),
  }),
})

const parts = createParts(themeSettings, { root: "section" })

const ThemeSettings = parts.Root

function Window({ scheme }: { scheme: "light" | "dark" }) {
  return (
    <span data-slot="theme-settings-window" data-color-scheme={scheme}>
      <span />
      <span>
        <span />
        <span />
        <span />
      </span>
    </span>
  )
}

function Example() {
  const heading = React.useId()
  return (
    <ThemeSettings aria-labelledby={heading}>
      {({ colorScheme: { value, system } }) => (
        <>
          <div data-slot="stack">
            <h3 id={heading}>Appearance</h3>
            <p data-slot="hint">Choose how the app looks on this device.</p>
          </div>
          <RadioGroup
            aria-labelledby={heading}
            value={value}
            onValueChange={(next, details) =>
              next && colorScheme.set(next, details)
            }
          >
            {choices.map((choice) => (
              <label key={choice.value} data-slot="theme-settings-choice">
                <span data-slot="theme-settings-preview">
                  <Window scheme={choice.value === "dark" ? "dark" : "light"} />
                  {choice.value === "system" && <Window scheme="dark" />}
                </span>
                <span data-slot="row">
                  <Radio value={choice.value}>
                    <RadioIndicator />
                  </Radio>
                  <span data-slot="stack">
                    <span>{choice.label}</span>
                    <span data-slot="hint">
                      {choice.value !== "system"
                        ? `Always ${choice.value}`
                        : system === "unknown"
                          ? "Matches your device"
                          : `${system === "dark" ? "Dark" : "Light"} right now`}
                    </span>
                  </span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </>
      )}
    </ThemeSettings>
  )
}

export {
  colorScheme,
  Example,
  ThemeSettings,
  themeSettings,
  type ThemeSettingsState,
}
