import { describe, expect, it } from "vitest";
import { generatePassword, passwordProblem } from "./password";

describe("passwordProblem", () => {
  it("accepts a password that meets the Supabase rules", () => {
    expect(passwordProblem("Dojo-Kolkata-2026")).toBeNull();
  });

  it("explains each rule a password breaks", () => {
    expect(passwordProblem("Short1a")).toBe("Use at least 12 characters.");
    expect(passwordProblem("alllowercase123")).toBe("Include an upper-case letter, a lower-case letter and a number.");
    expect(passwordProblem("NoDigitsAtAllHere")).toBe("Include an upper-case letter, a lower-case letter and a number.");
    expect(passwordProblem(`Aa1${"x".repeat(70)}`)).toBe("Use 72 characters or fewer.");
  });
});

describe("generatePassword", () => {
  it("makes four groups of four easy-to-read characters that pass the rules", () => {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword();
      expect(password).toMatch(/^[a-km-np-zA-HJ-NP-Z2-9]{4}(-[a-km-np-zA-HJ-NP-Z2-9]{4}){3}$/);
      expect(passwordProblem(password)).toBeNull();
    }
  });

  it("doesn't repeat itself", () => {
    const passwords = new Set(Array.from({ length: 200 }, generatePassword));
    expect(passwords.size).toBe(200);
  });
});
