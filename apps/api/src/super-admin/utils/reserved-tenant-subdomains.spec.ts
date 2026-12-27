import { isReservedTenantHost } from "./reserved-tenant-subdomains";

describe("isReservedTenantHost", () => {
  it("blocks hosts whose first label is reserved", () => {
    expect(isReservedTenantHost("https://scorm.nextlearn.com", ["scorm", "api"])).toBe(true);
    expect(isReservedTenantHost("https://API.nextlearn.com", ["scorm", "api"])).toBe(true);
  });

  it("allows hosts that only contain a reserved label deeper in the domain", () => {
    expect(isReservedTenantHost("https://academy.scorm.nextlearn.com", ["scorm"])).toBe(false);
    expect(isReservedTenantHost("https://scorm-academy.nextlearn.com", ["scorm"])).toBe(false);
  });

  it("allows every host when nothing is reserved", () => {
    expect(isReservedTenantHost("https://scorm.nextlearn.com", [])).toBe(false);
  });
});
