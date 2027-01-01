import type { SupportedLanguages } from "@repo/shared";
import type { Threshold } from "src/events/tenant/voice.event";

const copy = {
  fa: {
    low: "شما از 80 درصد از هزینه های دستیار صوتی خود استفاده کرده اید",
    full: "کمک هزینه های صوتی شما استفاده می شود",
    used: "استفاده شده استفاده شده",
    remaining: "باقی مانده",
    renews: "کمک هزینه شما تجدید می شود",
    trial: "این محاکمه شامل یک کمک هزینه برای کل محاکمه است.",
    warning: "هنگامی که کمک هزینه اجرا می شود، زبان آموزان می توانند در چت متن ادامه دهند.",
    blocked: "دانش آموزان هنوز هم می توانند با متن چت کنند. مکالمات صوتی جدید متوقف می شوند.",
    contact: "با مدیر حساب خود برای زمان صدا بیشتر تماس بگیرید.",
  },
  en: {
    low: "You've used 80% of your Voice Mentor allowance",
    full: "Your Voice Mentor allowance is used up",
    used: "Used",
    remaining: "Remaining",
    renews: "Your allowance renews on",
    trial: "The trial includes one allowance for the entire trial.",
    warning: "When the allowance runs out, learners can continue in text chat.",
    blocked: "Learners can still chat by text. New voice conversations are paused.",
    contact: "Contact your account manager for more voice time.",
  },
};

function duration(seconds: number, language: SupportedLanguages) {
  const whole = Math.floor(seconds);
  const parts = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
  return parts
    .map((value, index) => {
      if (!value && (whole || index !== 2)) return "";
      return new Intl.NumberFormat(language, {
        style: "unit",
        unit: ["hour", "minute", "second"][index],
        unitDisplay: "short",
      }).format(value);
    })
    .filter(Boolean)
    .join(" ");
}

export function voiceAlert(alert: Threshold, language: SupportedLanguages) {
  const labels = copy[language];
  const total = alert.totalSeconds;
  const used = Math.min(alert.usedSeconds, total);
  const remaining = Math.max(0, total - used);
  const full = remaining === 0 || alert.threshold === 100;
  const month = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Warsaw",
    year: "numeric",
    month: "2-digit",
  }).format(new Date(alert.occurredAt));
  const [year, monthNumber] = month.split("-").map(Number);
  const renewal = new Date(Date.UTC(year, monthNumber, 1)).toLocaleDateString(language, {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const period = alert.trial ? labels.trial : labels.renews + " " + renewal + ".";
  const summary =
    labels.used +
    " " +
    duration(used, language) +
    " / " +
    duration(total, language) +
    "  ·  " +
    labels.remaining +
    " " +
    duration(remaining, language);
  return {
    title: full ? labels.full : labels.low,
    content: [summary, full ? labels.blocked : labels.warning, period + " " + labels.contact].join(
      "\n\n",
    ),
  };
}
