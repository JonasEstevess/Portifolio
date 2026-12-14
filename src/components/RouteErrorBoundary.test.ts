import { describe, expect, it } from "vitest";
import { isChunkLoadError } from "./RouteErrorBoundary";

describe("isChunkLoadError", () => {
  it("recognises failed page downloads in Chrome, Safari and Firefox", () => {
    expect(isChunkLoadError(new TypeError("Failed to fetch dynamically imported module: /assets/Index-abc.js"))).toBe(true);
    expect(isChunkLoadError(new TypeError("Importing a module script failed."))).toBe(true);
    expect(isChunkLoadError(new TypeError("error loading dynamically imported module"))).toBe(true);
  });

  it("leaves ordinary bugs alone", () => {
    expect(isChunkLoadError(new TypeError("Cannot read properties of undefined"))).toBe(false);
    expect(isChunkLoadError("oops")).toBe(false);
  });
});
