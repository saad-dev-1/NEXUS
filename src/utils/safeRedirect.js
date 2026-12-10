// Only allow redirects to pages on this site ("/checkout"), never to
// another domain ("//evil.com" or "https://..."), which attackers use in phishing links.
export default function safeRedirect(value, fallback = "/") {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
