const ALLOWED = ["/write.html", "/gems.html", "/upload.html"];

export function safeNext(search) {
  const next = new URLSearchParams(search).get("next");
  return ALLOWED.includes(next) ? next : "/gems.html";
}
