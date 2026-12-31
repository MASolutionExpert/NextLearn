import { extractToken } from "src/utils/extract-token";

describe("extractToken", () => {
  it("should return token from specified cookie", () => {
    const request1 = {
      cookies: {
        access_token: "token",
      },
      headers: {},
    };
    expect(extractToken(request1, "access_token")).toBe("token");

    const request2 = {
      cookies: {
        refresh_token: "token",
      },
      headers: {},
    };
    expect(extractToken(request2, "refresh_token")).toBe("token");

    const request3 = {
      cookies: {
        access_token: "no-token",
        refresh_token: "token",
      },
      headers: {},
    };
    expect(extractToken(request3, "refresh_token")).toBe("token");
  });

  it("should return null if specified cookie does not exist", () => {
    const request = {
      cookies: {
        access_token: "token",
      },
      headers: {},
    };

    expect(extractToken(request, "refresh_token")).toBe(null);
  });

  it("should return token from authorization header if specified cookie does not exist", () => {
    const request = {
      cookies: {
        access_token: "no-token",
      },
      headers: {
        authorization: "Bearer token",
      },
    };

    expect(extractToken(request, "refresh_token")).toBe("token");
  });

  it("should return token from cookies instead of authorization header if specified cookie does exist", () => {
    const request = {
      cookies: {
        access_token: "token",
      },
      headers: {
        authorization: "Bearer no-token",
      },
    };

    expect(extractToken(request, "access_token")).toBe("token");
  });

  it("should return null if neither specified cookie or authorization header does not exist", () => {
    const request = {
      cookies: {},
      headers: {},
    };

    expect(extractToken(request, "access_token")).toBe(null);
  });

  it("should return null if authorization header is invalid", () => {
    const request = {
      cookies: {},
      headers: {
        authorization: "token",
      },
    };

    expect(extractToken(request, "access_token")).toBe(null);
  });
});
