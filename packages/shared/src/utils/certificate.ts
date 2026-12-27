import type { SupportedLanguages } from "../constants/languages";

export interface CertificateRenderTheme {
  titleColor: string;
  certifyTextColor: string;
  nameColor: string;
  courseNameColor: string;
  bodyTextColor: string;
  labelTextColor: string;
  lineColor: string;
  logoColor: string;
}

export const DEFAULT_CERTIFICATE_FONT_COLOR = "#000000";

export const defaultCertificateRenderTheme: CertificateRenderTheme = {
  titleColor: DEFAULT_CERTIFICATE_FONT_COLOR,
  certifyTextColor: DEFAULT_CERTIFICATE_FONT_COLOR,
  nameColor: DEFAULT_CERTIFICATE_FONT_COLOR,
  courseNameColor: DEFAULT_CERTIFICATE_FONT_COLOR,
  bodyTextColor: DEFAULT_CERTIFICATE_FONT_COLOR,
  labelTextColor: DEFAULT_CERTIFICATE_FONT_COLOR,
  lineColor: "#9ca3af",
  logoColor: DEFAULT_CERTIFICATE_FONT_COLOR,
};

export type BuildCertificateMarkupOptions = {
  studentName?: string;
  courseName?: string;
  completionDate?: string;
  expiryDate?: string;
  platformLogoUrl?: string | null;
  signatureImageUrl?: string | null;
  backgroundImageUrl?: string | null;
  platformName?: string;
  lang?: SupportedLanguages;
  colorTheme?: CertificateRenderTheme;
  isModal?: boolean;
  isDownload?: boolean;
  certificateKind?: CertificateKind;
  certificateId?: string;
};

export const CERTIFICATE_KIND = {
  COURSE: "course",
  LEARNING_PATH: "learningPath",
} as const;

export type CertificateKind = (typeof CERTIFICATE_KIND)[keyof typeof CERTIFICATE_KIND];

const certificateTranslations = {
  pl: {
    documentTitle: "Certyfikat ukończenia",
    fileName: "Certyfikat",
    certificate: "CERTYFIKAT",
    courseCompletion: "UKOŃCZENIA KURSU",
    certifyThat: "NINIEJSZYM ZAŚWIADCZA SIĘ, ŻE",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "ukończył/a kurs",
      [CERTIFICATE_KIND.LEARNING_PATH]: "ukończył/a ścieżkę rozwoju",
    },
    confirmation: "potwierdzając tym samym realizację programu szkoleniowego.",
    date: "Data",
    expiryDate: "Wygasa",
    signature: "Podpis",
    certificateId: "ID certyfikatu",
  },
  fa: {
    documentTitle: "گواهی پایان دوره",
    fileName: "گواهی",
    certificate: "گواهی",
    courseCompletion: "پایان دوره",
    certifyThat: "گواهی می‌شود که",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "با موفقیت دورهٔ زیر را به پایان رسانده است",
      [CERTIFICATE_KIND.LEARNING_PATH]: "با موفقیت مسیر یادگیری زیر را به پایان رسانده است",
    },
    confirmation: "این گواهی تأییدکنندهٔ شرکت در تمام برنامهٔ آموزشی است.",
    date: "تاریخ",
    expiryDate: "تاریخ انقضا",
    signature: "امضا",
    certificateId: "شناسهٔ گواهی",
  },
  en: {
    documentTitle: "Certificate of completion",
    fileName: "Certificate",
    certificate: "CERTIFICATE",
    courseCompletion: "OF COURSE COMPLETION",
    certifyThat: "THIS IS TO CERTIFY THAT",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "has successfully completed the course",
      [CERTIFICATE_KIND.LEARNING_PATH]: "has successfully completed the development path",
    },
    confirmation: "thereby confirming participation in the full training program.",
    date: "Date",
    expiryDate: "Expires",
    signature: "Signature",
    certificateId: "Certificate ID",
  },
  de: {
    documentTitle: "Abschlusszertifikat",
    fileName: "Zertifikat",
    certificate: "ZERTIFIKAT",
    courseCompletion: "KURSABSCHLUSS",
    certifyThat: "HIERMIT WIRD BESTÄTIGT, DASS",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "hat den Kurs erfolgreich abgeschlossen",
      [CERTIFICATE_KIND.LEARNING_PATH]: "hat den Entwicklungspfad erfolgreich abgeschlossen",
    },
    confirmation: "und bestätigt damit die Teilnahme am gesamten Schulungsprogramm.",
    date: "Datum",
    expiryDate: "Läuft ab",
    signature: "Unterschrift",
    certificateId: "Zertifikat-ID",
  },
  lt: {
    documentTitle: "Baigimo sertifikatas",
    fileName: "Sertifikatas",
    certificate: "SERTIFIKATAS",
    courseCompletion: "KURSO PABAIGOS",
    certifyThat: "ŠIUO PATVIRTINAMA, KAD",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "sėkmingai baigė kursą",
      [CERTIFICATE_KIND.LEARNING_PATH]: "sėkmingai baigė tobulėjimo kelią",
    },
    confirmation: "taip patvirtindamas dalyvavimą visoje mokymo programoje.",
    date: "Data",
    expiryDate: "Galioja iki",
    signature: "Parašas",
    certificateId: "Sertifikato ID",
  },
  cs: {
    documentTitle: "Certifikát o absolvování",
    fileName: "Certifikát",
    certificate: "CERTIFIKÁT",
    courseCompletion: "UKONČENÍ KURZU",
    certifyThat: "TÍMTO SE POTVRZUJE, ŽE",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "úspěšně absolvoval/a kurz",
      [CERTIFICATE_KIND.LEARNING_PATH]: "úspěšně dokončil/a rozvojovou cestu",
    },
    confirmation: "čímž potvrzuje účast na celém školicím programu.",
    date: "Datum",
    expiryDate: "Platí do",
    signature: "Podpis",
    certificateId: "ID certifikátu",
  },
  es: {
    documentTitle: "Certificado de finalización",
    fileName: "Certificado",
    certificate: "CERTIFICADO",
    courseCompletion: "DE FINALIZACIÓN DEL CURSO",
    certifyThat: "SE CERTIFICA QUE",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "ha completado correctamente el curso",
      [CERTIFICATE_KIND.LEARNING_PATH]: "ha completado correctamente la ruta de desarrollo",
    },
    confirmation: "confirmando así su participación en todo el programa formativo.",
    date: "Fecha",
    expiryDate: "Caduca",
    signature: "Firma",
    certificateId: "ID del certificado",
  },
  fr: {
    documentTitle: "Certificat de réussite",
    fileName: "Certificat",
    certificate: "CERTIFICAT",
    courseCompletion: "DE RÉUSSITE DU COURS",
    certifyThat: "CECI CERTIFIE QUE",
    successfulCompletion: {
      [CERTIFICATE_KIND.COURSE]: "a terminé avec succès le cours",
      [CERTIFICATE_KIND.LEARNING_PATH]: "a terminé avec succès le parcours de développement",
    },
    confirmation: "confirmant ainsi sa participation à l'ensemble du programme de formation.",
    date: "Date",
    expiryDate: "Expire le",
    signature: "Signature",
    certificateId: "ID du certificat",
  },
};

export function buildCertificateMarkup(options: BuildCertificateMarkupOptions): string {
  const {
    studentName = "",
    courseName = "",
    completionDate = "",
    expiryDate = "",
    platformLogoUrl,
    signatureImageUrl,
    backgroundImageUrl,
    lang = "en",
    colorTheme = defaultCertificateRenderTheme,
    isDownload = false,
    certificateKind = CERTIFICATE_KIND.COURSE,
    certificateId = "",
  } = options;

  const t = certificateTranslations[lang];

  const resolveColor = (key: keyof CertificateRenderTheme) =>
    normalizeCertificateColor(colorTheme[key], defaultCertificateRenderTheme[key]);

  const safeTheme: CertificateRenderTheme = {
    titleColor: resolveColor("titleColor"),
    certifyTextColor: resolveColor("certifyTextColor"),
    nameColor: resolveColor("nameColor"),
    courseNameColor: resolveColor("courseNameColor"),
    bodyTextColor: resolveColor("bodyTextColor"),
    labelTextColor: resolveColor("labelTextColor"),
    lineColor: resolveColor("lineColor"),
    logoColor: resolveColor("logoColor"),
  };
  const backgroundStyle = [
    "position:relative;",
    backgroundImageUrl
      ? `background-image:url("${escapeCssUrl(backgroundImageUrl)}");background-size:100% 100%;background-position:center;background-repeat:no-repeat;`
      : "background-color:white;",
  ].join("");

  const logoMarkup = platformLogoUrl
    ? `<img src="${escapeHtml(platformLogoUrl)}" alt="Platform Logo" class="aspect-auto h-11" />`
    : `<div class="h-11" style="color:${escapeHtml(safeTheme.logoColor)};">${NEXTLEARN_LOGO_SVG}</div>`;

  const signatureImageMarkup = signatureImageUrl
    ? `<img src="${escapeHtml(signatureImageUrl)}" alt="${escapeHtml(t.signature)}" class="mb-2 h-20 w-full object-contain" style="display:block;margin-bottom:8px;height:5rem;width:100%;object-fit:contain;" />`
    : '<div class="mb-2 h-20 w-full" aria-hidden="true" style="margin-bottom:8px;height:5rem;width:100%;"></div>';
  const footerGapClass = expiryDate ? "gap-x-16" : "gap-x-52";
  const expiryDateMarkup = expiryDate
    ? `<div class="flex w-[280px] flex-col items-center">
        <p
          class="text-[18px] text-gray-600"
          style="color:${escapeHtml(safeTheme.bodyTextColor)};"
        >
          ${escapeHtml(expiryDate)}
        </p>
        <hr
          class="mx-auto mb-3 w-full"
          style="border-color:${escapeHtml(safeTheme.lineColor)};"
        />
        <p
          class="text-[18px] uppercase text-gray-800"
          style="color:${escapeHtml(safeTheme.labelTextColor)};"
        >
          ${escapeHtml(t.expiryDate)}
        </p>
      </div>`
    : "";
  const certificateIdMarkup = certificateId
    ? `<p
        class="text-center whitespace-nowrap"
        style="position:absolute;left:0;right:0;bottom:16px;font-size:12px;letter-spacing:.05em;opacity:.7;color:${escapeHtml(safeTheme.labelTextColor)};"
      >
        ${escapeHtml(t.certificateId)}: ${escapeHtml(certificateId)}
      </p>`
    : "";

  const certificateBodyMarkup = `<div
    class="flex h-full w-full flex-col items-center justify-center gap-y-12 px-14 py-12"
    style="${escapeHtml(backgroundStyle)}"
  >
    ${logoMarkup}
    <div class="flex flex-col items-center justify-center gap-y-4">
      <p
        class="text-[62px] font-black uppercase tracking-wider"
        style="color:${escapeHtml(safeTheme.titleColor)};"
      >
        ${escapeHtml(t.certificate)}
      </p>
      <p
        class="text-[17px] font-semibold uppercase tracking-[0.2em]"
        style="color:${escapeHtml(safeTheme.certifyTextColor)};"
      >
        ${escapeHtml(t.certifyThat)}
      </p>
    </div>

    <div class="flex flex-col items-center justify-center">
      <p
        class="mb-4 text-[44px] tracking-wider"
        style="color:${escapeHtml(safeTheme.nameColor)};"
      >
        ${escapeHtml(studentName)}
      </p>
      <p
        class="text-[18px] text-gray-600"
        style="color:${escapeHtml(safeTheme.bodyTextColor)};"
      >
        ${escapeHtml(t.successfulCompletion[certificateKind])}
      </p>
      <p
        class="text-[24px]"
        style="color:${escapeHtml(safeTheme.courseNameColor)};"
      >
        "${escapeHtml(courseName)}"
      </p>
      <p
        class="text-[18px] text-gray-600"
        style="color:${escapeHtml(safeTheme.bodyTextColor)};"
      >
        ${escapeHtml(t.confirmation)}
      </p>
    </div>

    <div class="flex items-end ${footerGapClass}">
      <div class="flex w-[280px] flex-col items-center">
        <p
          class="text-[18px] text-gray-600"
          style="color:${escapeHtml(safeTheme.bodyTextColor)};"
        >
          ${escapeHtml(completionDate)}
        </p>
        <hr
          class="mx-auto mb-3 w-full"
          style="border-color:${escapeHtml(safeTheme.lineColor)};"
        />
        <p
          class="text-[18px] uppercase text-gray-800"
          style="color:${escapeHtml(safeTheme.labelTextColor)};"
        >
          ${escapeHtml(t.date)}
        </p>
      </div>

      ${expiryDateMarkup}

      <div class="flex w-[280px] flex-col items-center">
        ${signatureImageMarkup}
        <hr
          class="mx-auto mb-3 w-full"
          style="border-color:${escapeHtml(safeTheme.lineColor)};"
        />
        <p
          class="text-[18px] uppercase text-gray-800"
          style="color:${escapeHtml(safeTheme.labelTextColor)};"
        >
          ${escapeHtml(t.signature)}
        </p>
      </div>
    </div>

    ${certificateIdMarkup}
  </div>`;

  if (!isDownload) return certificateBodyMarkup;

  return `<div class="mx-auto h-[210mm] w-[297mm] overflow-hidden">${certificateBodyMarkup}</div>`;
}

export type CertificateDocumentOptions = {
  lang?: SupportedLanguages;
  courseName?: string;
  studentName?: string;
};

// File systems cap names at 255 UTF-8 bytes; the slack leaves room for a browser " (1)" suffix.
const MAX_CERTIFICATE_FILENAME_BYTES = 200;
const CERTIFICATE_FILENAME_SEPARATOR = " - ";
const CERTIFICATE_FILENAME_EXTENSION = ".pdf";
const FALLBACK_CERTIFICATE_FILENAME = "certificate.pdf";

export function buildCertificateDocumentTitle({
  lang = "en",
  courseName = "",
}: CertificateDocumentOptions = {}): string {
  const { documentTitle } = certificateTranslations[lang];
  const trimmedCourseName = courseName.trim();

  return trimmedCourseName ? `${documentTitle} – ${trimmedCourseName}` : documentTitle;
}

const sanitizeFilenamePart = (part: string) =>
  part
    // Bidi controls are invisible and can make a name display a fake extension.
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/[<>:"/\\|?*\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const utf8ByteLength = (text: string) => new TextEncoder().encode(text).length;

const truncateFilenamePart = (part: string, maxBytes: number) => {
  let truncatedPart = "";
  let byteLength = 0;

  for (const codePoint of part) {
    byteLength += utf8ByteLength(codePoint);
    if (byteLength > maxBytes) break;
    truncatedPart += codePoint;
  }

  return truncatedPart.replace(/[\s.\-–]+$/, "");
};

const joinFilenameParts = (parts: string[]) =>
  parts.filter(Boolean).join(CERTIFICATE_FILENAME_SEPARATOR);

export function buildCertificatePdfFilename({
  lang = "en",
  courseName = "",
  studentName = "",
}: CertificateDocumentOptions = {}): string {
  const translatedWord = sanitizeFilenamePart(certificateTranslations[lang].fileName);
  const learnerName = sanitizeFilenamePart(studentName);
  // Only the course name is shortened, so the translated word and the learner name always survive.
  const courseBudget =
    MAX_CERTIFICATE_FILENAME_BYTES -
    utf8ByteLength(
      `${joinFilenameParts([translatedWord, learnerName])}${CERTIFICATE_FILENAME_SEPARATOR}${CERTIFICATE_FILENAME_EXTENSION}`,
    );
  const coursePart = truncateFilenamePart(sanitizeFilenamePart(courseName), courseBudget);
  // Safety net for a learner name that alone exceeds the limit.
  const baseName = truncateFilenamePart(
    joinFilenameParts([translatedWord, coursePart, learnerName]),
    MAX_CERTIFICATE_FILENAME_BYTES - utf8ByteLength(CERTIFICATE_FILENAME_EXTENSION),
  );

  return `${baseName}${CERTIFICATE_FILENAME_EXTENSION}`;
}

// Letters that NFD does not split into an ASCII base letter plus a combining mark.
const NON_DECOMPOSING_LETTERS: Record<string, string> = {
  Ł: "L",
  ł: "l",
  ß: "ss",
  Ø: "O",
  ø: "o",
  Đ: "D",
  đ: "d",
  Æ: "AE",
  æ: "ae",
  Œ: "OE",
  œ: "oe",
};
const NON_DECOMPOSING_LETTER_PATTERN = new RegExp(
  `[${Object.keys(NON_DECOMPOSING_LETTERS).join("")}]`,
  "g",
);

const toAsciiFilenamePart = (part: string) =>
  part
    .normalize("NFD")
    .replace(NON_DECOMPOSING_LETTER_PATTERN, (letter) => NON_DECOMPOSING_LETTERS[letter] ?? "")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/["\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const toAsciiCertificateFilename = (filename: string) => {
  const asciiBaseName = filename
    .replace(/\.pdf$/i, "")
    .split(CERTIFICATE_FILENAME_SEPARATOR)
    .map(toAsciiFilenamePart)
    .filter(Boolean)
    .join(CERTIFICATE_FILENAME_SEPARATOR);

  return /[a-z0-9]/i.test(asciiBaseName)
    ? `${asciiBaseName}${CERTIFICATE_FILENAME_EXTENSION}`
    : FALLBACK_CERTIFICATE_FILENAME;
};

// RFC 5987 attr-char excludes the sub-delims that encodeURIComponent leaves unescaped.
const encodeRfc5987Value = (value: string) =>
  encodeURIComponent(value).replace(
    /['()*!]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );

export function buildCertificateContentDisposition(filename: string): string {
  return `attachment; filename="${toAsciiCertificateFilename(filename)}"; filename*=UTF-8''${encodeRfc5987Value(filename)}`;
}

export function buildCertificateHtmlDocument(
  html: string,
  options: CertificateDocumentOptions = {},
): string {
  // Chromium copies <html lang> and <title> into the PDF /Lang and /Title entries.
  return `<!DOCTYPE html>
<html lang="${options.lang ?? "en"}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }
      html, body {
        width: 297mm;
        height: 210mm;
        overflow: hidden;
        background-color: white;
      }
      body > * {
        width: 297mm;
        height: 210mm;
        transform-origin: top left;
      }
    </style>
    <title>${escapeHtml(buildCertificateDocumentTitle(options))}</title>
    <style>${CERTIFICATE_STYLES}</style>
    ${CERTIFICATE_CONTENT_SECURITY_POLICY}
  </head>
  <body>
    ${html}
  </body>
</html>`;
}

/** The NextLearn wordmark, shown wherever a tenant has not uploaded its own logo. */
export const NEXTLEARN_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 64" fill="none"><rect width="64" height="64" rx="17" fill="#3454D1"/><path d="M16 47V17h7l18 20V17h7v30h-7L23 27v20z" fill="#fff"/><path d="M30 14h10l-5 7z" fill="#71E6D7"/><g stroke="currentColor" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"><path d="M80 47V17l22 30V17M129 37h-17c0-15 18-16 17 0m-17 0q1 15 16 8M137 27l15 20m0-20-15 20M163 19v22q0 8 8 6m-13-20h12M181 17v30h17M221 37h-17c0-15 18-16 17 0m-17 0q1 15 16 8M247 27v20m0-10a9 10 0 1 1-18 0 9 10 0 1 1 18 0M257 27v20m0-12q3-9 11-8M276 27v20m0-12c0-10 17-13 17 0v12"/></g></svg>`;
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeCssUrl(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[\u0000-\u001f\u007f]/g, "");
}

export function normalizeCertificateColor(
  value: string | null | undefined,
  fallback = "#1f2937",
): string {
  return value && /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)
    ? value
    : fallback;
}

export const CERTIFICATE_CONTENT_SECURITY_POLICY = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; font-src data: blob:; frame-src 'none'; base-uri 'none'; form-action 'none'" />`;

export const CERTIFICATE_STYLES = `
  *, ::before, ::after { box-sizing: border-box; margin: 0; padding: 0; border: 0 solid; }
  html { line-height: 1.5; font-family: ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"; -webkit-text-size-adjust: 100%; }
  img, svg { display: block; vertical-align: middle; }
  img { max-width: 100%; height: auto; }
  hr { height: 0; color: inherit; border-top-width: 1px; }
  .flex { display: flex; }
  .flex-col { flex-direction: column; }
  .items-center { align-items: center; }
  .items-end { align-items: flex-end; }
  .justify-center { justify-content: center; }
  .h-full { height: 100%; }
  .w-full { width: 100%; }
  .h-11 { height: 2.75rem; }
  .h-16 { height: 4rem; }
  .h-20 { height: 5rem; }
  .w-\\[280px\\] { width: 280px; }
  .h-\\[210mm\\] { height: 210mm; }
  .w-\\[297mm\\] { width: 297mm; }
  .aspect-auto { aspect-ratio: auto; }
  .object-contain { object-fit: contain; }
  .mx-auto { margin-inline: auto; }
  .mb-2 { margin-bottom: .5rem; }
  .mb-3 { margin-bottom: .75rem; }
  .mb-4 { margin-bottom: 1rem; }
  .mt-2 { margin-top: .5rem; }
  .px-14 { padding-inline: 3.5rem; }
  .py-12 { padding-block: 3rem; }
  .gap-y-4 { row-gap: 1rem; }
  .gap-y-10 { row-gap: 2.5rem; }
  .gap-y-12 { row-gap: 3rem; }
  .gap-x-12 { column-gap: 3rem; }
  .gap-x-16 { column-gap: 4rem; }
  .gap-x-52 { column-gap: 13rem; }
  .text-\\[16px\\] { font-size: 16px; }
  .text-\\[17px\\] { font-size: 17px; }
  .text-\\[18px\\] { font-size: 18px; }
  .text-\\[24px\\] { font-size: 24px; }
  .text-\\[44px\\] { font-size: 44px; }
  .text-\\[62px\\] { font-size: 62px; }
  .font-black { font-weight: 900; }
  .font-semibold { font-weight: 600; }
  .uppercase { text-transform: uppercase; }
  .tracking-wider { letter-spacing: .05em; }
  .tracking-\\[0\\.2em\\] { letter-spacing: .2em; }
  .text-gray-600 { color: #4b5563; }
  .text-gray-800 { color: #1f2937; }
  .text-center { text-align: center; }
  .whitespace-nowrap { white-space: nowrap; }
  .overflow-hidden { overflow: hidden; }
`;
