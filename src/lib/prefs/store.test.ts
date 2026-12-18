import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_PREFS, PREFS_KEY, __resetPrefsForTests, setPrefs } from "./store";

describe("preferences", () => {
  beforeEach(() => {
    localStorage.clear();
    __resetPrefsForTests();
  });

  it("defaults to calm starter mode, demo vault, Arabic digits, amounts visible", () => {
    expect(DEFAULT_PREFS).toEqual({
      mode: "starter",
      privacy: false,
      numerals: "arab",
      vault: "demo",
    });
  });

  it("persists and mirrors privacy onto <html>", () => {
    setPrefs({ privacy: true, vault: "personal" });
    expect(document.documentElement.dataset.privacy).toBe("on");
    expect(document.documentElement.dataset.vault).toBe("personal");
    expect(JSON.parse(localStorage.getItem(PREFS_KEY)!)).toMatchObject({
      privacy: true,
      vault: "personal",
    });
  });
});
