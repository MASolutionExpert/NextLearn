import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSmsSettingsActions } from "~/api/mutations/admin/useSmsSettingsActions";
import { useSmsSettings } from "~/api/queries/admin/useSmsSettings";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Switch } from "~/components/ui/switch";

export function SmsSettings() {
  const query = useSmsSettings();
  const { t } = useTranslation();
  if (!query.data) return <p role="status">{t(query.isError ? "sms.error" : "sms.loading")}</p>;
  return <Editor data={query.data} />;
}
function Editor({ data }: { data: NonNullable<ReturnType<typeof useSmsSettings>["data"]> }) {
  const { t, i18n } = useTranslation();
  const [enabled, enable] = useState(data.enabled);
  const [sender, setSender] = useState(data.sender);
  const [template, setTemplate] = useState(data.template);
  const [key, setKey] = useState("");
  const [removeKey, remove] = useState(false);
  const [recipient, setRecipient] = useState("");
  const action = useSmsSettingsActions(
    {
      enabled,
      sender: sender.trim(),
      template: template.trim(),
      key: key.trim() || undefined,
      removeKey,
    },
    recipient,
  );
  const dirty =
    !!key ||
    removeKey ||
    sender !== data.sender ||
    template !== data.template ||
    enabled !== data.enabled;
  const ready = !!key.trim() || (data.hasKey && !removeKey);
  const result = action.data;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!action.isPending && dirty)
          action.mutate("save", {
            onSuccess: () => {
              setKey("");
              remove(false);
              setSender(sender.trim());
              setTemplate(template.trim());
            },
          });
      }}
    >
      <fieldset
        disabled={action.isPending}
        className="grid min-w-0 gap-6 md:grid-cols-2"
        onChange={() => action.reset()}
      >
        <div className="flex items-center justify-between gap-3 md:col-span-2">
          <Label htmlFor="sms-enabled">{t("sms.enabled")}</Label>
          <Switch
            id="sms-enabled"
            dir="ltr"
            checked={enabled}
            disabled={removeKey}
            onCheckedChange={(v) => {
              action.reset();
              enable(v);
            }}
          />
        </div>
        <div className="min-w-0">
          <Label htmlFor="sms-key">{t("sms.key")}</Label>
          <Input
            id="sms-key"
            dir="ltr"
            autoComplete="new-password"
            type="password"
            className="mt-2 text-left"
            value={key}
            maxLength={512}
            disabled={removeKey}
            required={enabled && !data.hasKey}
            onChange={(event) => setKey(event.target.value)}
          />
          {data.hasKey && <p className="body-sm mt-2 text-neutral-600">{t("sms.keep")}</p>}
          {data.hasKey && !enabled && !key && (
            <div className="mt-3 flex items-center gap-2">
              <Switch
                dir="ltr"
                size="sm"
                id="sms-clear"
                checked={removeKey}
                onCheckedChange={(v) => {
                  action.reset();
                  remove(v);
                }}
              />
              <Label htmlFor="sms-clear">{t("sms.clear")}</Label>
            </div>
          )}
        </div>
        <div className="min-w-0">
          <Label htmlFor="sms-sender">{t("sms.sender")}</Label>
          <Input
            className="mt-2 text-left"
            id="sms-sender"
            dir="ltr"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={20}
            value={sender}
            onChange={(event) =>
              setSender(
                event.target.value.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16)),
              )
            }
          />
          <p className="body-sm mt-2 text-neutral-600">{t("sms.default")}</p>
        </div>
        <div className="min-w-0">
          <Label htmlFor="sms-template">{t("sms.template")}</Label>
          <Input
            id="sms-template"
            dir="ltr"
            className="mt-2 text-left"
            maxLength={100}
            value={template}
            onChange={(event) => setTemplate(event.target.value)}
          />
          <p className="body-sm mt-2 text-neutral-600">{t("sms.hint")}</p>
        </div>
        <div className="min-w-0">
          <Label htmlFor="sms-recipient">{t("sms.recipient")}</Label>
          <Input
            id="sms-recipient"
            dir="ltr"
            className="mt-2 text-left"
            type="tel"
            maxLength={24}
            placeholder="09xxxxxxxxx"
            value={recipient}
            onChange={(event) => setRecipient(event.target.value)}
          />
          <p className="body-sm mt-2 text-neutral-600">{t("sms.cost")}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-3 md:col-span-2">
          <Button
            size="sm"
            type="button"
            variant="outline"
            disabled={!ready}
            onClick={() => action.mutate("account")}
          >
            {t("sms.check")}
          </Button>
          <Button
            size="sm"
            type="button"
            variant="outline"
            disabled={!data.enabled || dirty || !recipient.trim()}
            onClick={() => action.mutate("send")}
          >
            {t("sms.send")}
          </Button>
          <Button size="sm" type="submit" disabled={!dirty || (enabled && !ready)}>
            {t("adminEnvsView.overview.saveChanges")}
          </Button>
        </div>
      </fieldset>
      <p className="body-sm mt-3" role="status">
        {action.isPending
          ? t("sms.loading")
          : action.isError
            ? t(
                (action.error as { response?: { status?: number } })?.response?.status === 429
                  ? "sms.cooldown"
                  : "sms.error",
              )
            : result?.action === "account"
              ? t("sms.credit", {
                  amount: new Intl.NumberFormat(i18n.language).format(result.credit),
                })
              : result?.action === "send"
                ? t("sms.accepted", { id: result.messageId })
                : result?.action === "save"
                  ? t("sms.saved")
                  : null}
      </p>
    </form>
  );
}
