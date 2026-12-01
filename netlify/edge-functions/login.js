// Asks for a username and password before any page is shown.
// Logins live in the Netlify environment variable BUILDER_LOGINS,
// written as  user1:password1,user2:password2  (never in this file).
// If the variable is missing, nobody gets in.
export default async (request, context) => {
  const logins = (Netlify.env.get("BUILDER_LOGINS") || "")
    .split(",").map((s) => s.trim()).filter(Boolean);
  const header = request.headers.get("authorization") || "";
  if (logins.length && header.startsWith("Basic ")) {
    let given = "";
    try { given = new TextDecoder().decode(Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0))); } catch (_) {}
    if (logins.includes(given)) return context.next();
  }
  return new Response("Login required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="AI Policy Builder", charset="UTF-8"', "Cache-Control": "no-store" },
  });
};
export const config = { path: "/*" };
