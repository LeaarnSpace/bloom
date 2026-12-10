import { describe, expect, it } from "vitest";
import { formFailure, formFile, formText, formTexts, formValues, oneOf } from "./forms";

const form = () => {
  const f = new FormData();
  f.append("title", "  Swim camp ");
  f.append("days", "mon");
  f.append("days", " ");
  f.append("days", "wed");
  f.append("$ACTION_ID", "x");
  f.append("cover", new File([], "empty.png"));
  return f;
};

describe("form helpers", () => {
  it("reads text, repeats and files", () => {
    expect(formText(form(), "title")).toBe("Swim camp");
    expect(formText(form(), "missing")).toBe("");
    expect(formTexts(form(), "days")).toEqual(["mon", "wed"]);
    expect(formFile(form(), "cover")).toBeNull();
  });

  it("collects values to refill a form, skipping files and React's own fields", () => {
    expect(formValues(form())).toEqual({ title: "  Swim camp ", days: "mon, ,wed" });
  });

  it("counts failed submits", () => {
    expect(formFailure({}, { message: "x" })).toEqual({ message: "x", attempt: 1 });
    expect(formFailure({ attempt: 2 }, {}).attempt).toBe(3);
  });

  it("picks an option", () => {
    expect(oneOf(["a", "b"] as const, "b")).toBe("b");
    expect(oneOf(["a", "b"] as const, "c")).toBeUndefined();
  });
});
