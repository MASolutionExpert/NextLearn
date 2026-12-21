import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail } from "lucide-react";

import { ApiClient } from "~/api/api-client";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";

const api = ApiClient.api;
type Draft = Parameters<typeof api.envControllerSaveMailSettings>[0];
const read = async () => (await api.envControllerMailSettings()).data.data;

export function MailSettings() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const query = useQuery({
    queryKey: ["admin", "mailSettings"],
    queryFn: read,
    enabled: open,
    staleTime: 0,
    gcTime: 0,
  });
  return (
    <details
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="mb-6 rounded-xl border border-neutral-200 bg-white p-5"
    >
      <summary className="cursor-pointer font-semibold">
        <Mail className="mx-2 inline h-5 w-5" />
        {t("mailSettings.title")}
      </summary>
      {open &&
        (query.isError ? (
          <p role="alert">{t("mailSettings.error")}</p>
        ) : query.data ? (
          <MailForm data={query.data} refresh={() => query.refetch()} />
        ) : (
          <p aria-busy="true">…</p>
        ))}
    </details>
  );
}
type Action = "save" | "verify" | "send";
function MailForm({
  data,
  refresh,
}: {
  data: Awaited<ReturnType<typeof read>>;
  refresh: () => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const { hasPassword, defaultAdapter, ...initial } = data;
  const [v, set] = useState<Draft>(initial);
  const [recipient, setRecipient] = useState("");
  const [password, passwordSet] = useState("");
  const [notice, notify] = useState("");
  const smtp = v.mode === "smtp",
    active = smtp || v.mode === "ses";
  const unchanged =
    v.mode === initial.mode &&
    v.host === initial.host &&
    v.port === initial.port &&
    v.tls === initial.tls &&
    v.region === initial.region &&
    v.username === initial.username;
  const keep = hasPassword && unchanged;
  const change = (patch: Partial<Draft>) => {
    notify("");
    set((prev) => ({ ...prev, ...patch }));
  };
  const action = useMutation({
    retry: false,
    mutationFn: async (kind: Action) => {
      const body: Draft = {
        ...v,
        ...(password && active ? { password } : {}),
        ...(kind === "send" ? { recipient } : {}),
      };
      if (kind === "save") {
        await api.envControllerSaveMailSettings(body);
        passwordSet("");
        await refresh();
      } else await api.envControllerTestMail(body);
      return kind;
    },
    onSuccess: (kind) =>
      notify(
        kind === "save"
          ? t("mailSettings.saved")
          : kind === "verify"
            ? t("mailSettings.verified")
            : t("mailSettings.sent"),
      ),
    onError: () => notify(t("mailSettings.error")),
  });
  const field = (key: "host" | "username" | "from" | "sender" | "region", title: string) => (
    <div>
      <Label htmlFor={"mail-" + key}>{title}</Label>
      <Input
        id={"mail-" + key}
        dir={key === "sender" ? "auto" : "ltr"}
        value={v[key]}
        type={key === "from" ? "email" : "text"}
        required={key !== "sender"}
        autoComplete="off"
        onChange={(e) => {
          if (key === "host" || key === "username" || key === "region") passwordSet("");
          change({ [key]: e.target.value });
        }}
      />
    </div>
  );
  const selectClass =
    "block h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm";
  return (
    <form
      className="mt-5"
      onSubmit={(event) => {
        event.preventDefault();
        const kind = (event.nativeEvent as SubmitEvent).submitter?.getAttribute(
          "value",
        ) as Action | null;
        if (!action.isPending) action.mutate(kind || "save");
      }}
    >
      <fieldset disabled={action.isPending} className="grid gap-4 md:grid-cols-2">
        <div>
          <Label htmlFor="mail-mode">{t("mailSettings.provider")}</Label>
          <select
            id="mail-mode"
            className={selectClass}
            value={v.mode}
            onChange={(e) => {
              passwordSet("");
              change({ mode: e.target.value as Draft["mode"] });
            }}
          >
            <option value="inherit">
              {t("mailSettings.inherit")} ({defaultAdapter})
            </option>
            <option value="disabled">{t("mailSettings.disabled")}</option>
            <option value="smtp">SMTP</option>
            <option value="ses">Amazon SES</option>
          </select>
        </div>
        {!active && <p className="self-end text-sm text-neutral-600">{t("mailSettings.clear")}</p>}
        {smtp && (
          <>
            <div>
              <Label htmlFor="mail-port">{t("mailSettings.security")}</Label>
              <select
                id="mail-port"
                className={selectClass}
                value={v.port}
                onChange={(e) => {
                  passwordSet("");
                  const port = Number(e.target.value);
                  change({ port, tls: port === 465 ? "tls" : "starttls" });
                }}
              >
                {[465, 587, 2525, 25].map((port) => (
                  <option key={port} value={port}>
                    {port} · {port === 465 ? "TLS" : "STARTTLS"}
                  </option>
                ))}
              </select>
            </div>
            {field("host", t("mailSettings.host"))}
          </>
        )}
        {active && (
          <>
            {!smtp && field("region", t("mailSettings.region"))}
            {field("username", smtp ? t("mailSettings.user") : "AWS Access Key ID")}
            <div>
              <Label htmlFor="mail-pass">
                {smtp ? t("mailSettings.password") : "AWS Secret Access Key"}
              </Label>
              <Input
                id="mail-pass"
                dir="ltr"
                type="password"
                autoComplete="new-password"
                value={password}
                required={!keep}
                placeholder={keep ? t("mailSettings.keep") : ""}
                onChange={(e) => {
                  notify("");
                  passwordSet(e.target.value);
                }}
              />
            </div>
            {field("from", t("mailSettings.from"))}
            {field("sender", t("mailSettings.sender"))}
            <div>
              <Label htmlFor="mail-recipient">{t("mailSettings.recipient")}</Label>
              <Input
                id="mail-recipient"
                dir="ltr"
                type="email"
                autoComplete="off"
                value={recipient}
                onChange={(e) => {
                  notify("");
                  setRecipient(e.target.value);
                }}
              />
            </div>
          </>
        )}
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <Button type="submit" value="save">
            {t("mailSettings.save")}
          </Button>
          {active && (
            <>
              <Button type="submit" variant="outline" value="verify">
                {t("mailSettings.verify")}
              </Button>
              <Button type="submit" variant="outline" value="send" disabled={!recipient}>
                {t("mailSettings.send")}
              </Button>
            </>
          )}
        </div>
      </fieldset>
      <p role="status" className="mt-3 text-sm">
        {action.isPending ? "…" : notice}
      </p>
    </form>
  );
}
