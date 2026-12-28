import axios from "axios";
import { NotFoundException } from "@nestjs/common";
import { sourceSettings, updateSource } from "./learning-sources";
import { EnvController } from "./env.controller";
import type { EnvService } from "./services/env.service";
import type { CurrentUserType } from "src/common/types/current-user.type";

jest.mock("axios");
const post = jest.mocked(axios.post),
  get = jest.mocked(axios.get);
const save = jest.fn(),
  read = jest.fn(),
  remove = jest.fn();
const env = {
  bulkUpsertInternalEnv: save,
  getEnv: read,
  removeEnvValues: remove,
} as unknown as EnvService;
const actor = {} as CurrentUserType;
const config = { address: "https://8.8.8.8/lms", identifier: "8", secret: "mock-token" };
const input = { ...config, provider: "moodle", action: "connect" } as const;
beforeEach(() => jest.resetAllMocks());
it("verifies the framework filter and saves only after success", async () => {
  post.mockResolvedValue({ data: [{ id: 7, shortname: "Math" }] });
  expect(await updateSource(env, input, actor)).toEqual({
    items: [{ title: "Math", detail: "7" }],
  });
  const [url, body, options] = post.mock.calls[0];
  expect(url).toBe(config.address + "/webservice/rest/server.php");
  expect((body as URLSearchParams).get("filters[0][value]")).toBe("8");
  expect(options?.maxRedirects).toBe(0);
  expect(save).toHaveBeenCalledTimes(1);
});
it.each([
  "http://example.org",
  "https://127.0.0.1",
  "https://169.254.169.254",
  "https://user@host.test",
])("rejects unsafe URLs %s", async (address) => {
  await expect(updateSource(env, { ...input, address }, actor)).rejects.toThrow("Cannot verify");
  expect(post).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
});
it("handles application errors without forwarding credentials", async () => {
  post.mockResolvedValue({ data: { exception: "mock-token" } });
  await expect(updateSource(env, input, actor)).rejects.toThrow("Cannot verify");
  expect(save).not.toHaveBeenCalled();
});
it("refreshes only the stored URL and hides secrets", async () => {
  read.mockResolvedValue({ value: JSON.stringify(config) });
  expect(JSON.stringify(await sourceSettings(env))).not.toContain("mock-token");
  post.mockResolvedValue({ data: [] });
  await updateSource(env, { ...input, action: "refresh", address: "https://example.org" }, actor);
  expect(post.mock.calls[0][0]).toContain(config.address);
  expect(save).not.toHaveBeenCalled();
});
it("reads Graph metadata without returning tokens", async () => {
  const id = "11111111-2222-3333-4444-555555555555";
  post.mockResolvedValue({ data: { access_token: "private" } });
  get.mockResolvedValue({
    data: { value: [{ displayName: "Training", status: "completed", extra: "private" }] },
  });
  expect(
    await updateSource(env, { ...input, provider: "defender", address: id, identifier: id }, actor),
  ).toEqual({ items: [{ title: "Training", detail: "completed" }] });
  expect(get.mock.calls[0][1]?.headers?.Authorization).toBe("Bearer private");
});
it("removes only the selected source and blocks generic reads", async () => {
  await updateSource(env, { provider: "defender", action: "disconnect" }, actor);
  expect(remove).toHaveBeenCalledWith(["TENANT_DEFENDER_SOURCE"], actor);
  for (const key of ["TENANT_DEFENDER_SOURCE", "TENANT_MOODLE_SOURCE"])
    await expect(EnvController.prototype.getEnvKey.call({ envService: env }, key)).rejects.toThrow(
      NotFoundException,
    );
  expect(read).not.toHaveBeenCalled();
});
