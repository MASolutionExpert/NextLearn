import { getRouteLeaves } from "../../../../routeInventory";

const hasDesignSystemRoute = (development: boolean) =>
  getRouteLeaves(development).some(({ path }) => path === "design-system");

describe("/design-system route", () => {
  it("is excluded in production", () => {
    expect(hasDesignSystemRoute(false)).toBe(false);
  });

  it("is registered for development", () => {
    expect(hasDesignSystemRoute(true)).toBe(true);
  });
});
