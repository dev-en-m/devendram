const SANS = "Inter,'Helvetica Neue',Helvetica,Arial,sans-serif";
const DISPLAY = "'Helvetica Neue',Helvetica,Arial,sans-serif";
const SERIF = "'PT Serif',Georgia,'Times New Roman',serif";

const paragraph = (content) =>
  `<p class="prose" style="margin:0 0 20px;font-family:${SERIF};font-size:16px;line-height:28px;color:#364153">${content}</p>`;

export const bookEmailHtml = (link) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>Your book from devendram.com</title>
<style>
:root { color-scheme: light dark; }
@media (prefers-color-scheme: dark) {
  .page { background: #101828 !important; }
  .ink { color: #ffffff !important; }
  .prose { color: #d1d5dc !important; }
  .muted { color: #99a1af !important; }
  .mark { background: #4ade80 !important; color: #101828 !important; }
  .rule, .action { border-color: #364153 !important; }
  .link { color: #4ade80 !important; }
}
</style>
</head>
<body class="page" style="margin:0;padding:0;background:#ffffff">
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff">
<tr><td align="center" style="padding:48px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td align="left">
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 32px">
<tr>
<td class="mark" width="36" height="36" align="center" valign="middle" style="width:36px;height:36px;border-radius:18px;background:#15803d;color:#ffffff;font-family:${DISPLAY};font-size:13px;line-height:36px;font-weight:700;letter-spacing:0.5px">DM</td>
<td class="ink" valign="middle" style="padding-left:16px;font-family:${DISPLAY};font-size:17px;font-weight:700;letter-spacing:0.425px;color:#1e2939">DEVENDRA MULEWA</td>
</tr>
</table>
<h1 class="ink" style="margin:0 0 8px;font-family:${DISPLAY};font-size:17px;line-height:26px;font-weight:700;color:#101828">Your book is ready</h1>
${paragraph("You asked for a free book from devendram.com. Confirm your email, and the download starts.")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px">
<tr><td class="action" style="border:1px solid #d1d5dc;border-radius:4px"><a class="ink" href="${link}" style="display:inline-block;padding:12px 16px;font-family:${SANS};font-size:14px;line-height:20px;color:#1e2939;text-decoration:none">Get the book</a></td></tr>
</table>
${paragraph("The link works for 24 hours. After you confirm, I will also email you when I publish a new book. You can unsubscribe at any time.")}
${paragraph("Devendra")}
<div class="rule muted" style="margin:32px 0 0;padding:20px 0 0;border-top:1px solid #e5e7eb;font-family:${SANS};font-size:14px;line-height:20px;color:#6a7282">
<p style="margin:0 0 12px">If the button does not work, open this link:<br><a class="link" href="${link}" style="color:#15803d;word-break:break-all">${link}</a></p>
<p style="margin:0 0 12px">If you did not ask for this, ignore this email.</p>
<p style="margin:0"><a class="muted" href="https://devendram.com" style="color:#6a7282;text-decoration:none">devendram.com</a></p>
</div>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
