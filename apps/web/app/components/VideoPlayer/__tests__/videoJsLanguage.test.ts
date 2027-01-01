import videojs from "video.js";

import { resolveVideoJsLanguage } from "../videoJsLanguage";

const originalLanguages = { ...videojs.options.languages };

afterEach(() => {
  videojs.options.languages = { ...originalLanguages };
});

describe("resolveVideoJsLanguage", () => {
  it("registers Persian player controls", () => {
    expect(resolveVideoJsLanguage("fa")).toBe("fa");
    expect(videojs.options.languages.fa.Play).toBe("پخش");
    expect(videojs.options.languages.fa.Pause).toBe("توقف");
  });

  it("does not register retired languages", () => {
    expect(resolveVideoJsLanguage("pl")).toBe("en");
  });

  it("falls back to English when Video.js ships no dictionary for the UI language", () => {
    expect(resolveVideoJsLanguage("lt")).toBe("en");
  });

  it("falls back to English for an unknown language", () => {
    expect(resolveVideoJsLanguage("xx")).toBe("en");
  });
});
