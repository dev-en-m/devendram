export function handleClick(event, send) {
  if (!event.isTrusted) return;
  const article = event.target.closest('[data-testid="bookmark"]')?.closest("article");
  if (!article) return;
  const hrefs = [...article.querySelectorAll('a[href*="/status/"]')].map((a) => a.getAttribute("href"));
  const text = article.querySelector('[data-testid="tweetText"]')?.textContent ?? "";
  send({ type: "x-bookmark", hrefs, text });
}
