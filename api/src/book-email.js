import { promises as dns } from "node:dns";
import { bookEmailHtml } from "./book-email-html.js";
import { esc, site } from "./share-page.js";

const FROM = "Devendra Mulewa <books@mail.devendram.com>";
const DNS_WAIT = 2000;
const SEND_WAIT = 5000;

export async function canReceiveEmail(address) {
  const lookup = dns.resolveMx(address.split("@")[1]).then(
    (records) => records.some(({ exchange }) => exchange),
    ({ code }) => code !== "ENOTFOUND" && code !== "ENODATA"
  );
  let timer;
  const slow = new Promise((resolve) => {
    timer = setTimeout(resolve, DNS_WAIT, true);
  });
  return Promise.race([lookup, slow]).finally(() => clearTimeout(timer));
}

const linkFor = (token) => `${site()}/books/confirm.html#${token}`;

const intro = (title) => `You asked for ${title ? `the free book “${title}”` : "a free book"} from devendram.com.`;

const text = (link, title) => `Hi,

${intro(title)} Open this link to confirm your email and download the book:

${link}

The link works for 24 hours. After you confirm, I will also email you when I publish a new book. You can unsubscribe at any time.

If you did not ask for this, ignore this email.

Devendra`;

const post = (to, token, key, title) =>
  fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
      "idempotency-key": key,
    },
    body: JSON.stringify({ from: FROM, to: [to], subject: "Your book from devendram.com", text: text(linkFor(token), title), html: bookEmailHtml(linkFor(token), esc(intro(title))) }),
    signal: AbortSignal.timeout(SEND_WAIT),
  }).then(
    (res) => res.status,
    () => 0
  );

export async function sendBookEmail(to, token, key, title) {
  let status = await post(to, token, key, title);
  if (status === 0 || status === 429 || status >= 500) status = await post(to, token, key, title);
  if (status >= 200 && status < 300) return true;
  console.error("book email failed", status);
  return false;
}
