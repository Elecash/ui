// @vitest-environment node
import { Component } from "@angular/core"
import { describe, expect, test } from "vitest"
import {
  Calendar,
  CalendarMonthSelect,
  CalendarYearSelect,
} from "../src/calendar"
import { render } from "./render"

@Component({
  selector: "test-root",
  imports: [Calendar, CalendarMonthSelect, CalendarYearSelect],
  template: `
    <div
      uiCalendar
      locale="en-US"
      defaultMonth="1990-06"
      min="1920-01-01"
      max="2026-10-16"
    >
      <select uiCalendarMonthSelect aria-label="Month"></select>
      <select uiCalendarYearSelect aria-label="Year"></select>
    </div>
  `,
})
class Selects {}

describe("calendar on the server", () => {
  test("the month and year selects mark the shown month and year", async () => {
    const html = await render(Selects)
    const selected = [...html.matchAll(/<option[^>]*\sselected[^>]*>/g)]
    expect(selected.map(([tag]) => tag.match(/value="(\d+)"/)?.[1])).toEqual([
      "6",
      "1990",
    ])
  })
})
