import { siteConfig } from "@/lib/site-config";

/**
 * The look of every email that goes to a customer: the red Adelina logo on
 * top, the words in the site's dark brown on its cream, and a small footer.
 * Everything is left-aligned (the 520px column sits in the middle of a wide
 * window). Tables and inline styles only, the way email clients still need it; the
 * fonts fall back to the reader's own, since web fonts don't load in Gmail.
 * Every email also carries the same words as plain text.
 */

const SITE = `https://${siteConfig.domain}`;
// A PNG, not the SVG the site uses: Gmail and Outlook don't show SVGs.
const LOGO = `${SITE}/brand/logo-cherry-email.png`;

const CREAM = "#f6f0e5";
const BROWN = "#241b14";
const BROWN_DIM = "#6b5f52";
const FONT = "Helvetica Neue, Helvetica, Arial, sans-serif";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface BrandedEmail {
  /** The first line the inbox shows next to the subject. */
  preview: string;
  /** One string per paragraph; a single line break inside one is kept. */
  paragraphs: string[];
}

/** HTML and plain text for one email in the Adelina look. */
export function brandedEmail({ preview, paragraphs }: BrandedEmail): { html: string; text: string } {
  const body = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 18px;text-align:left;font-family:${FONT};font-size:16px;line-height:1.55;color:${BROWN};">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>Adelina</title>
</head>
<body style="margin:0;padding:0;background:${CREAM};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${CREAM};">
<tr><td align="center" style="padding:40px 20px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;text-align:left;">
<tr><td align="left" style="padding:0 0 36px;text-align:left;">
<a href="${SITE}" style="text-decoration:none;"><img src="${LOGO}" width="160" height="57" alt="Adelina" style="display:block;border:0;width:160px;height:auto;"></a>
</td></tr>
<tr><td align="left" style="padding:0;text-align:left;">${body}</td></tr>
<tr><td align="left" style="padding:28px 0 0;border-top:1px solid #ece2cf;text-align:left;">
<p style="margin:0;font-family:${FONT};font-size:12px;line-height:1.6;letter-spacing:0.02em;text-transform:uppercase;color:${BROWN_DIM};">
Small-batch gelato · ${escapeHtml(siteConfig.city)}<br>
<a href="${SITE}" style="color:${BROWN_DIM};text-decoration:underline;">${siteConfig.domain}</a> · <a href="${siteConfig.instagram}" style="color:${BROWN_DIM};text-decoration:underline;">${escapeHtml(siteConfig.instagramHandle)}</a>
</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [...paragraphs, `—\nAdelina · Small-batch gelato · ${siteConfig.city}\n${SITE}`].join("\n\n");
  return { html, text };
}

/**
 * Who customer emails come from: Leandro, writing in his own voice. Replies
 * go to the brand Gmail (siteConfig.replyEmail), since adelina.nyc has no
 * inbox. Alerts to Leandro himself keep the orders@ address.
 */
export const CUSTOMER_FROM = "Leandro from Adelina <leandro@adelina.nyc>";

/** The Pint Club welcome, in Leandro's voice. */
export const WELCOME_EMAIL = {
  subject: "You're in — welcome to the Pint Club",
  paragraphs: [
    "You're in, and I'm glad you're here.",
    "You hear first. Every time I make a batch of pints, I'll write to you here a day before it opens in the shop. Batches are tiny and go fast, so that day matters.",
    "You taste what's next. New flavors from my kitchen, before anyone else. Tell me which one I should make next: just reply to this email, it comes straight to me.",
    "No spam, only pints. Leave anytime.",
    "— Leandro",
  ],
};

/** Splits text written with blank lines between paragraphs (the Pint Club welcome) into paragraphs. */
export function paragraphsOf(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
