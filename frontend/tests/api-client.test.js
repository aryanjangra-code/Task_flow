import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiRequestError, apiRequest, setToken } from "../src/api/client";

describe("API client", () => {
  beforeEach(() => {
    setToken(null);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("adds the bearer token and parses JSON", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: vi.fn().mockResolvedValue(JSON.stringify({ ok: true })),
    });
    vi.stubGlobal("fetch", fetchMock);
    setToken("test-token");

    await expect(apiRequest("/test")).resolves.toEqual({ ok: true });
    expect(fetchMock.mock.calls[0][1].headers.get("Authorization")).toBe(
      "Bearer test-token"
    );
  });

  it("handles empty 204 responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, status: 204, text: vi.fn() })
    );

    await expect(apiRequest("/tasks/1", { method: "DELETE" })).resolves.toBeNull();
  });

  it("parses field errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        text: vi.fn().mockResolvedValue(
          JSON.stringify({
            message: "Invalid request data",
            errors: [{ field: "title", message: "Title is required" }],
          })
        ),
      })
    );

    await expect(apiRequest("/tasks")).rejects.toMatchObject({
      name: "ApiRequestError",
      status: 400,
      errors: [{ field: "title", message: "Title is required" }],
    });
  });

  it("turns network failures into a useful error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    await expect(apiRequest("/test")).rejects.toBeInstanceOf(ApiRequestError);
  });
});
