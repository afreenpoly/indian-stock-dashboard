import { it, expect } from "vitest";
import { environment } from "../lib/env";
import { money } from "../lib/format";
it("fails closed without configuration", () =>
  expect(environment({})).toBeNull());
it("uses lakh grouping", () => expect(money(123456.78)).toBe("₹1,23,456.78"));
