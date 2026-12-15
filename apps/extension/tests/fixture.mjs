import { once } from "node:events";
import { cp, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
// Playwright routing can miss the first navigation created by chrome.tabs.create.
// Change only the origins in a temporary copy, never the production manifest.
export async function localSites(source, mock) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "modu-da-ai-test-"));
  await cp(source, dir, { recursive: true });
  const hosts = ["ai.daum.net", "all.adot.ai", "ai4all.kakao.com", "chatkit.kakao.com"];
  const visits = [];
  const posts = [];
  const servers = [];
  const origins = [];
  for (const [i, host] of hosts.entries()) {
    const ip = `site${i}.localhost`;
    const server = createServer(async (req, res) => {
      visits.push(new URL(req.url, `https://${host}`));
      // The extension calls the sites' APIs cross-origin, as a real extension page would.
      const cors = {
        "Access-Control-Allow-Origin": req.headers.origin ?? "*",
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Headers": "content-type,x-requested-with,authorization,accept",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Private-Network": "true",
      };
      if (req.method === "OPTIONS") {
        res.writeHead(204, cors);
        res.end();
        return;
      }
      let body = "";
      for await (const chunk of req) body += chunk;
      const json = body ? JSON.parse(body) : undefined;
      if (req.method === "POST") posts.push({ host, url: req.url, body: json });
      const out = mock(host, req.url, json);
      if (typeof out === "object") {
        setTimeout(() => {
          if (out.sse) {
            res.writeHead(200, { ...cors, "Content-Type": "text/event-stream" });
            for (const e of out.sse)
              res.write(
                `${e.event ? `event: ${e.event}\n` : ""}data: ${JSON.stringify(e.data)}\n\n`,
              );
          } else res.writeHead(200, { ...cors, "Content-Type": "application/json" });
          res.end(out.sse ? undefined : JSON.stringify(out.json));
        }, out.delay ?? 0);
        return;
      }
      res.writeHead(200, { ...cors, "Content-Type": "text/html; charset=utf-8" });
      res.end(out);
    });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    servers.push(server);
    origins.push(`http://${ip}:${server.address().port}`);
  }
  for (const f of await readdir(dir, { recursive: true })) {
    if (!f.endsWith(".js") && f !== "manifest.json") continue;
    const file = path.join(dir, f);
    let text = await readFile(file, "utf8");
    for (const [i, host] of hosts.entries()) {
      const ip = new URL(origins[i]).hostname;
      text = text
        .replaceAll(`https://${host}`, f === "manifest.json" ? `http://${ip}` : origins[i])
        .replaceAll(host, ip);
    }
    await writeFile(file, text);
  }
  return {
    dir,
    visits,
    posts,
    close: async () => {
      for (const server of servers) server.close();
      await rm(dir, { recursive: true, force: true });
    },
  };
}
