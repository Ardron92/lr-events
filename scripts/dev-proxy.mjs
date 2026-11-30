/**
 * Optional local proxy for the browser preview.
 *
 * The VATSIM booking and member APIs do not send CORS headers, so a browser
 * cannot call them directly. Native iOS/Android builds do not need this file.
 *
 *   npm run proxy
 *   EXPO_PUBLIC_BOOKINGS_BASE=http://localhost:8787/api \
 *   EXPO_PUBLIC_MEMBERS_BASE=http://localhost:8787/v2 \
 *   npx expo start --web
 */
import http from "node:http";

const PORT = Number(process.env.PORT ?? 8787);

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Accept, Content-Type",
};

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    res.end();
    return;
  }

  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  let target;
  if (url.pathname.startsWith("/api/")) {
    target = `https://atc-bookings.vatsim.net${url.pathname}${url.search}`;
  } else if (url.pathname.startsWith("/v2/")) {
    target = `https://api.vatsim.net${url.pathname}${url.search}`;
  } else if (url.pathname === "/health") {
    res.writeHead(200, { ...CORS, "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  } else {
    res.writeHead(404, { ...CORS, "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Use /api/... or /v2/..." }));
    return;
  }

  try {
    const upstream = await fetch(target, {
      headers: { Accept: "application/json", "User-Agent": "LR-Events-Dev/1.0" },
      signal: AbortSignal.timeout(20_000),
    });
    const body = await upstream.text();
    res.writeHead(upstream.status, {
      ...CORS,
      "Content-Type": upstream.headers.get("content-type") ?? "application/json",
      "Cache-Control": "no-store",
    });
    res.end(body);
  } catch (error) {
    res.writeHead(502, { ...CORS, "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: String(error) }));
  }
});

server.listen(PORT, () => {
  console.log(`VATSIM dev proxy → http://localhost:${PORT}`);
  console.log(`  /api/booking?... → atc-bookings.vatsim.net/api/booking?...`);
  console.log(`  /v2/members/:cid → api.vatsim.net/v2/members/:cid`);
});
