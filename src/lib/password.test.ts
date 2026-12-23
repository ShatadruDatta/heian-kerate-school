import { describe, expect, it } from "vitest";
import { centrePasswordProblem, generatePassword, passwordProblem } from "./password";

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

describe("centrePasswordProblem", () => {
  it("accepts anything from 6 to 20 characters", () => {
    for (const password of ["dojo26", "123456", "salt lake!", "ALLCAPS", "a".repeat(20), "কলকাতা২০২৬"]) {
      expect(centrePasswordProblem(password)).toBeNull();
    }
  });

  it("explains a password that is too short or too long", () => {
    expect(centrePasswordProblem("")).toBe("Use at least 6 characters.");
    expect(centrePasswordProblem("abcde")).toBe("Use at least 6 characters.");
    expect(centrePasswordProblem("a".repeat(21))).toBe("Use 20 characters or fewer.");
  });

  it("counts characters the way Supabase does", () => {
    expect(centrePasswordProblem("🥋🥋🥋")).toBe("Use at least 6 characters.");
    expect(centrePasswordProblem("🥋".repeat(20))).toBeNull();
  });
});

describe("generatePassword", () => {
  it("makes four groups of four easy-to-read characters that pass the rules", () => {
    for (let i = 0; i < 200; i++) {
      const password = generatePassword();
      expect(password).toMatch(/^[a-km-np-zA-HJ-NP-Z2-9]{4}(-[a-km-np-zA-HJ-NP-Z2-9]{4}){3}$/);
      expect(passwordProblem(password)).toBeNull();
      expect(centrePasswordProblem(password)).toBeNull();
    }
  });

  it("doesn't repeat itself", () => {
    const passwords = new Set(Array.from({ length: 200 }, generatePassword));
    expect(passwords.size).toBe(200);
  });
});
