import { resolve, sep } from "node:path";
const root = resolve(import.meta.dir, "dist");
if (!(await Bun.file(resolve(root, "index.html")).exists())) {
  console.error("Build the storefront first: bun run build");
  process.exit(1);
}
const server = Bun.serve({
  port: Number(process.env.PORT || 4174),
  hostname: process.env.HOST || "0.0.0.0",
  async fetch(request) {
    if (!["GET", "HEAD"].includes(request.method))
      return new Response("This is a demo. No purchases are accepted.", {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    let path: string;
    try {
      path = decodeURIComponent(new URL(request.url).pathname);
    } catch {
      return new Response("Bad request", { status: 400 });
    }
    const filePath = resolve(root, "." + path);
    if (filePath !== root && !filePath.startsWith(root + sep))
      return new Response("Not found", { status: 404 });
    const file = Bun.file(filePath);
    const exists = filePath !== root && (await file.exists());
    if (!exists && path !== "/" && path.includes("."))
      return new Response("Not found", { status: 404 });
    return new Response(
      request.method === "HEAD"
        ? null
        : exists
          ? file
          : Bun.file(resolve(root, "index.html")),
      {
        headers: {
          "Content-Type": exists ? file.type : "text/html; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          "Cache-Control": path.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "no-cache",
          "Content-Security-Policy":
            "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'none'",
        },
      },
    );
  },
});
console.log(`Rickety Stools demo is ready at http://127.0.0.1:${server.port}`);
