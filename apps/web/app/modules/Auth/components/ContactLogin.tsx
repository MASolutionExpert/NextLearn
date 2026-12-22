import { asciiDigits, mobileOf } from "@repo/shared";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { ApiClient } from "~/api/api-client";
import { handleAuthSuccess } from "~/api/mutations/helpers/handleAuthSuccess";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";

export function ContactLogin({
  magic,
  email,
  sms,
}: {
  magic: boolean;
  email: boolean;
  sms: boolean;
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(remaining - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  const label =
    magic && email
      ? sms
        ? "accessPhone.contactLabel"
        : "loginView.field.email"
      : "accessPhone.phone";
  async function submit(resend = false) {
    if (busy) return;
    const phone = mobileOf(value);
    if (
      !(phone && sms) &&
      !(magic && email && z.string().email().safeParse(value.trim()).success)
    ) {
      setError(t(magic ? "accessPhone.contact" : "sms.recipient"));
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (magic)
        await ApiClient.api.authControllerCreateMagicLink({ email: phone ?? value.trim() });
      else if (!sent || resend) await ApiClient.api.authControllerRequestOtp({ phone: phone! });
      else {
        await ApiClient.api.authControllerVerifyOtp({ phone: phone!, code: asciiDigits(code) });
        await handleAuthSuccess();
        return;
      }
      setSent(true);
      setCode("");
      setRemaining(60);
    } catch (e) {
      const status = (e as { response?: { status: number } }).response?.status;
      setError(
        t(
          status === 429
            ? "sms.cooldown"
            : status === 401
              ? "accessPhone.invalid"
              : "accessPhone.unavailable",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  if (!sms && !email)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {t("accessPhone.unavailable")}
      </p>
    );
  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="contact-login">{t(label)}</Label>
        <Input
          required
          type={magic && email ? "text" : "tel"}
          autoComplete="username"
          id="contact-login"
          dir="ltr"
          className="text-left"
          value={value}
          readOnly={sent}
          maxLength={254}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      {sent && (
        <p role="status" className="text-sm text-muted-foreground">
          {t(magic ? "accessPhone.linkSent" : "accessPhone.codeSent")}
        </p>
      )}
      {sent && !magic && (
        <div className="grid gap-2">
          <Label htmlFor="access-code">{t("accessPhone.code")}</Label>
          <Input
            autoFocus
            required
            id="access-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            dir="ltr"
            className="text-center tracking-widest"
            maxLength={6}
            minLength={6}
            value={code}
            onChange={(e) => setCode(asciiDigits(e.target.value).replace(/[^0-9]/g, ""))}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {(!magic || !sent) && (
        <Button disabled={busy} type="submit">
          {t(
            magic
              ? "magicLinkView.button.sendLink"
              : sent
                ? "loginView.button.login"
                : "accessPhone.send",
          )}
        </Button>
      )}
      {sent && (
        <div className="flex justify-between">
          <Button
            type="button"
            disabled={busy}
            variant="ghost"
            onClick={() => {
              setSent(false);
              setCode("");
              setError("");
            }}
          >
            {t("accessPhone.change")}
          </Button>
          <Button
            type="button"
            disabled={busy || remaining > 0}
            variant="ghost"
            onClick={() => void submit(true)}
          >
            {t("accessPhone.resend")} {remaining || ""}
          </Button>
        </div>
      )}
    </form>
  );
}
