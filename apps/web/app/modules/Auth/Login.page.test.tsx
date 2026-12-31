import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import { screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { version } from "~/../version.json";
import { mockReactRouter } from "~/utils/mocks/react-router-mock";
import { server } from "~/utils/mocks/node";
import { renderWith } from "~/utils/testUtils";

import LoginPage from "./Login.page";

vi.mock("../../../api/api-client");
vi.mock("~/api/queries/useLoginPageFiles", () => ({
  default: () => ({ data: { resources: [] } }),
}));
vi.mock("~/components/PlatformLogo", () => ({ PlatformLogo: () => <div /> }));

const { mockedToast } = vi.hoisted(() => ({ mockedToast: vi.fn() }));
vi.mock("~/components/ui/use-toast", async (importOriginal) => ({
  ...(await importOriginal<typeof import("~/components/ui/use-toast")>()),
  toast: mockedToast,
}));

mockReactRouter();

beforeEach(() => {
  server.use(http.get("*/api/auth/channels", () => HttpResponse.json({ data: { otp: false } })));
});
const login = vi.hoisted(() => vi.fn());
vi.mock("~/api/mutations/useLoginUser", () => ({ useLoginUser: () => ({ mutateAsync: login }) }));
const methods = vi.hoisted(() => ({
  password: false,
  magicLink: true,
  google: false,
  microsoft: false,
  slack: false,
  entraId: false,
}));
vi.mock("~/api/queries/useLoginMethods", () => ({ useLoginMethods: () => ({ data: methods }) }));

it("hides the entire password form and separator while keeping magic link independent", () => {
  const Stub = createRoutesStub([{ path: "/", Component: LoginPage }]);
  renderWith({ withQuery: true }).render(<Stub />);
  expect(screen.queryByLabelText("National ID or email")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  expect(screen.queryByText(/Remember me/i)).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Login" })).not.toBeInTheDocument();
  expect(screen.queryByText(/or continue with/i)).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /send login link/i })).toBeInTheDocument();
  expect(screen.queryByText(/Enter your email below/i)).not.toBeInTheDocument();
});
it("can hide magic link without hiding password login", async () => {
  methods.password = true;
  methods.magicLink = false;
  const Stub = createRoutesStub([{ path: "/", Component: LoginPage }]);
  renderWith({ withQuery: true }).render(<Stub />);
  expect(screen.getByRole("tab", { name: "SMS code" })).toHaveAttribute("aria-selected", "true");
  await userEvent.setup().click(screen.getByRole("tab", { name: "Use password" }));
  expect(screen.getByLabelText("National ID or email")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /send login link/i })).not.toBeInTheDocument();
  expect(screen.queryByText(/or continue with/i)).not.toBeInTheDocument();
  methods.password = false;
  methods.magicLink = true;
});

vi.mock("~/api/queries/useGlobalSettings", () => ({
  useGlobalSettingsSuspense: () => ({
    data: {},
  }),
}));

describe("Login page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  const RouterStub = createRoutesStub([
    {
      path: "/",
      Component: LoginPage,
    },
  ]);

  it("renders without crashing", () => {
    renderWith({ withQuery: true }).render(<RouterStub />);

    expect(screen.getByRole("heading", { name: "Login" })).toBeInTheDocument();
  });

  it("shows only the current version as a changelog link", () => {
    renderWith({ withQuery: true }).render(<RouterStub />);

    expect(screen.getByRole("link", { name: version })).toHaveAttribute(
      "href",
      `https://github.com/MASolutionExpert/NextLearn/commits/main#${version}`,
    );
    expect(screen.queryByText(/App Version|Wersja aplikacji/i)).not.toBeInTheDocument();
  });

  it("shows a translated toast for an OAuth login error returned by the API", async () => {
    renderWith({ withQuery: true }).render(
      <RouterStub initialEntries={["/?error=loginView.oauthError.providerError"]} />,
    );

    await waitFor(() => {
      expect(mockedToast).toHaveBeenCalledWith({
        variant: "destructive",
        description:
          "We couldn't get your account details from the sign-in provider. Please try again.",
      });
    });
  });

  it("submits the form with valid data", async () => {
    methods.password = true;
    try {
      renderWith({ withQuery: true }).render(<RouterStub />);

      const user = userEvent.setup();
      await user.click(screen.getByRole("tab", { name: "Use password" }));
      await user.type(screen.getByLabelText("National ID or email"), "test@example.com");
      await user.type(screen.getByLabelText("Password"), "password123");
      await user.click(screen.getByRole("button", { name: "Login" }));

      await waitFor(() => {
        expect(login).toHaveBeenCalledWith({
          data: expect.objectContaining({ email: "test@example.com", password: "password123" }),
        });
      });
    } finally {
      methods.password = false;
    }
  });
});
