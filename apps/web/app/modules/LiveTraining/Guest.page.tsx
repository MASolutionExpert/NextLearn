import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "~/components/ui/button";
import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import "@livekit/components-styles";
type Room = { provider: string; url: string; token: string };
export default function Guest() {
  const { t } = useTranslation();
  const [room, set] = useState<Room>();
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const [name, update] = useState("");
  async function enter() {
    wait(true);
    fail(false);
    try {
      const r = await fetch("/api/meetings/guest", {
        method: "POST",
        credentials: "omit",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), token: location.hash.slice(1) }),
      });
      if (!r.ok) throw Error();
      set((await r.json()).data);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  if (room) {
    if (room.provider === "bbb" || room.provider === "adobe")
      return (
        <main className="mx-auto my-12 grid max-w-lg gap-4 rounded-xl border bg-white p-6">
          <p>{t(room.provider === "adobe" ? "meetings.adobeGuest" : "meetings.newWindow")}</p>
          <a
            className="rounded-lg bg-primary-700 p-3 text-center text-white"
            href={room.url}
            rel="noreferrer"
          >
            {t("meetings.enter")}
          </a>
        </main>
      );
    if (room.provider === "plugnmeet")
      return (
        <div className="flex h-[100dvh] flex-col">
          <Button onClick={() => set(undefined)}>{t("liveTrainingView.meeting.leave")}</Button>
          <iframe
            title={t("meetings.title")}
            className="w-full flex-1"
            referrerPolicy="no-referrer"
            allow="camera; microphone; fullscreen; autoplay"
            src={room.url + "/?access_token=" + encodeURIComponent(room.token)}
          />
        </div>
      );
    return (
      <LiveKitRoom
        data-lk-theme="default"
        style={{ height: "100dvh" }}
        token={room.token}
        serverUrl={room.url}
        audio={false}
        video={false}
        onDisconnected={() => set(undefined)}
      >
        <VideoConference />
      </LiveKitRoom>
    );
  }
  return (
    <main className="grid min-h-screen place-items-center bg-neutral-50 p-4">
      <form
        className="grid w-full max-w-sm gap-4 rounded-xl border bg-white p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!busy) void enter();
        }}
      >
        <h1 className="text-xl font-semibold">{t("meetings.guest")}</h1>
        <label>
          {t("meetings.name")}
          <input
            autoComplete="name"
            required
            maxLength={64}
            className="mt-2 w-full rounded-md border p-3"
            value={name}
            onChange={(e) => update(e.target.value)}
          />
        </label>
        {error && <p role="alert">{t("meetings.unavailable")}</p>}
        <Button disabled={busy || !name.trim()}>{busy ? "…" : t("meetings.enter")}</Button>
      </form>
    </main>
  );
}
