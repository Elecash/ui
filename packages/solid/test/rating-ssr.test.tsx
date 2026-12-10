import { renderToString } from "@solidjs/web"
import { expect, test } from "vitest"
import { Rating, RatingItem } from "../src/rating"

test("a rating makes a plain child of its item once per star", () => {
  let icons = 0
  const Icon = () => {
    icons++
    return <svg aria-hidden="true" />
  }
  renderToString(() => (
    <Rating aria-label="Rating">
      <RatingItem>
        <Icon />
      </RatingItem>
    </Rating>
  ))
  expect(icons).toBe(5)
})

test("a rating calls a function child of its item once per star", () => {
  let icons = 0
  const Icon = (props: { fill: number }) => {
    icons++
    return <svg aria-hidden="true" data-fill={props.fill} />
  }
  renderToString(() => (
    <Rating aria-label="Rating" defaultValue={2}>
      <RatingItem>{(state) => <Icon fill={state.fill} />}</RatingItem>
    </Rating>
  ))
  expect(icons).toBe(5)
})
