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
  const hosts = ["ai.daum.net", "all.adot.ai", "ai4all.kakao.com"];
  const visits = [];
  const servers = [];
  const origins = [];
  for (const [i, host] of hosts.entries()) {
    const ip = `site${i}.localhost`;
    const server = createServer((req, res) => {
      visits.push(new URL(req.url, `https://${host}`));
      const out = mock(host, req.url);
      if (typeof out === "object") {
        setTimeout(() => {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(out.json));
        }, out.delay ?? 0);
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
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
    close: async () => {
      for (const server of servers) server.close();
      await rm(dir, { recursive: true, force: true });
    },
  };
}
