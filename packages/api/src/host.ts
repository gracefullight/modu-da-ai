// Local OpenAI-compatible HTTP server. Chrome starts it as a native messaging host for the
// API build of the extension; each request is forwarded to the extension, which calls the
// services with the browser's login. Listens on 127.0.0.1 only and requires the API key.
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { resolve } from "node:path";
import type { Readable, Writable } from "node:stream";
import {
  chunk,
  completion,
  delta,
  type FromExtension,
  failure,
  models,
  plan,
  RequestError,
  remember,
  type ToExtension,
} from "@modu-da-ai/protocol";

export interface Bridge {
  /** Send to the extension; `on` gets every reply with the same id until it returns true. */
  request(message: ToExtension, on: (m: FromExtension) => boolean | undefined): () => void;
  connected(): boolean;
}

/** Chrome's ID for an unpacked extension: sha256 of its absolute path, hex mapped to a–p. */
export function unpackedId(path: string) {
  const hex = createHash("sha256").update(resolve(path)).digest("hex").slice(0, 32);
  return [...hex].map((c) => String.fromCharCode(97 + Number.parseInt(c, 16))).join("");
}

// ── Native messaging framing: 4-byte little-endian length + UTF-8 JSON ────────────────
export function frame(message: unknown) {
  const body = Buffer.from(JSON.stringify(message), "utf8");
  const head = Buffer.alloc(4);
  head.writeUInt32LE(body.length, 0);
  return Buffer.concat([head, body]);
}

export function reader(onMessage: (m: unknown) => void) {
  let buf = Buffer.alloc(0);
  return (data: Buffer) => {
    buf = Buffer.concat([buf, data]);
    while (buf.length >= 4) {
      const size = buf.readUInt32LE(0);
      if (buf.length < 4 + size) return;
      const body = buf.subarray(4, 4 + size).toString("utf8");
      buf = buf.subarray(4 + size);
      try {
        onMessage(JSON.parse(body));
      } catch {}
    }
  };
}

/** Bridge over the native messaging pipes Chrome gives the host. */
export function nativeBridge(input: Readable, output: Writable): Bridge {
  const waiting = new Map<string, (m: FromExtension) => boolean | undefined>();
  let hello = false;
  input.on(
    "data",
    reader((raw) => {
      const m = raw as FromExtension;
      if (m.type === "hello") {
        hello = true;
        return;
      }
      if ("id" in m && waiting.get(m.id)?.(m)) waiting.delete(m.id);
    }),
  );
  return {
    connected: () => hello,
    request(message, on) {
      waiting.set(message.id, on);
      output.write(frame(message));
      return () => waiting.delete(message.id);
    },
  };
}

// ── HTTP ─────────────────────────────────────────────────────────────────────────────
export interface Options {
  key: string;
  port: number;
  bridge: Bridge;
  /** Milliseconds to wait for one answer. */
  timeout?: number;
  now?: () => number;
}

const LIMIT = 900_000; // Chrome caps host→extension messages at 1 MB.
/**
 * Status for a failed or timed-out service answer. OpenAI clients retry 408, 429 and 5xx
 * on their own, and every retry opens another conversation in the user's account, so a
 * service failure is reported as a non-retryable 424 (Failed Dependency).
 */
const FAILED = 424;

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function body(req: IncomingMessage) {
  return new Promise<string>((resolve, reject) => {
    let size = 0;
    const parts: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > LIMIT) {
        reject(new RequestError("request body is too large"));
        req.destroy();
      } else parts.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(parts).toString("utf8")));
    req.on("error", reject);
  });
}

function same(a: string, b: string) {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

export function server(o: Options) {
  const threads = new Map<string, { url?: string; turn?: number }>();
  const hash = (k: string) => createHash("sha256").update(k).digest("hex");
  const find = (k: string) => threads.get(hash(k));
  const keep = (entries: { key: string; value: { url?: string; turn?: number } }[]) => {
    for (const e of entries) threads.set(hash(e.key), e.value);
    while (threads.size > 1000) threads.delete(threads.keys().next().value as string);
  };
  const timeout = o.timeout ?? 5 * 60_000;
  const now = o.now ?? (() => Math.floor(Date.now() / 1000));
  const hosts = new Set([`127.0.0.1:${o.port}`, `localhost:${o.port}`]);

  return createServer(async (req, res) => {
    // DNS rebinding and web pages: only local hosts, never a browser origin.
    if (!hosts.has(req.headers.host ?? "") || /^https?:/i.test(req.headers.origin ?? ""))
      return json(res, 403, failure("forbidden", "invalid_request_error", "forbidden"));
    const auth = req.headers.authorization ?? "";
    const given = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!same(given, o.key))
      return json(res, 401, failure("invalid API key", "invalid_request_error", "invalid_api_key"));
    const path = new URL(req.url ?? "/", "http://localhost").pathname.replace(/\/+$/, "");

    if (req.method === "GET" && path === "/v1/models")
      return json(res, 200, {
        object: "list",
        data: models.map((m) => ({ id: m.id, object: "model", created: 0, owned_by: m.owner })),
      });
    const one = path.match(/^\/v1\/models\/([^/]+)$/)?.[1];
    if (req.method === "GET" && one) {
      const m = models.find((x) => x.id === decodeURIComponent(one));
      return m
        ? json(res, 200, { id: m.id, object: "model", created: 0, owned_by: m.owner })
        : json(res, 404, failure("model not found", "invalid_request_error", "model_not_found"));
    }
    if (!o.bridge.connected())
      return json(
        res,
        503,
        failure("the extension is not connected", "server_error", "extension_unavailable"),
      );
    if (req.method === "GET" && path === "/health") {
      const id = randomUUID();
      const stop = o.bridge.request({ id, type: "status" }, (m) => {
        if (m.type !== "status") return;
        json(res, 200, {
          extension: true,
          services: models.map((x) => ({ model: x.id, logged_in: m.reachable[x.service] })),
        });
        return true;
      });
      res.on("close", stop);
      return;
    }
    if (req.method !== "POST" || path !== "/v1/chat/completions")
      return json(res, 404, failure("not found", "invalid_request_error", "not_found"));

    let p: ReturnType<typeof plan>;
    let stream = false;
    try {
      const parsed = JSON.parse(await body(req));
      stream = parsed?.stream === true;
      p = plan(parsed, find);
    } catch (e) {
      const err = e instanceof RequestError ? e : new RequestError("body must be valid JSON");
      return json(res, 400, failure(err.message, "invalid_request_error", undefined, err.param));
    }

    const id = `chatcmpl-${randomUUID().replaceAll("-", "")}`;
    const created = now();
    let sent = "";
    let ended = false;
    let stop = () => {};
    const end = () => {
      ended = true;
      clearTimeout(timer);
      stop();
    };
    const write = (data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`);
    // The event stream starts with the first text, so a failure before that still gets a
    // real HTTP status that clients can act on.
    const sse = (data: unknown) => {
      if (!res.headersSent) {
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        });
        write(chunk(id, p.service, created, { role: "assistant", content: "" }));
      }
      write(data);
    };
    const fail = (status: number, message: string, type: string, code: string) => {
      if (stream && res.headersSent) {
        write(failure(message, type, code));
        res.end("data: [DONE]\n\n");
      } else json(res, status, failure(message, type, code));
    };
    const timer = setTimeout(() => {
      if (ended) return;
      end();
      fail(FAILED, "the service did not answer in time", "server_error", "timeout");
    }, timeout);
    stop = o.bridge.request(
      { id, type: "send", service: p.service, prompt: p.prompt, prev: p.prev },
      (m) => {
        if (ended) return true;
        if (m.type === "text") {
          const more = delta(sent, m.partial);
          if (stream && more) {
            sent += more;
            sse(chunk(id, p.service, created, { content: more }));
          }
          return;
        }
        if (m.type === "error") {
          end();
          if (m.login)
            fail(
              401,
              `${models[p.service].name}에 로그인돼 있지 않아요. 브라우저에서 로그인하세요.`,
              "authentication_error",
              "service_login_required",
            );
          else fail(FAILED, m.message || "the service failed", "server_error", "upstream_error");
          return true;
        }
        if (m.type !== "done") return;
        end();
        const answer = m.reply.answer ?? "";
        keep(remember(p, m.reply, [answer, sent]));
        if (!answer && !sent) {
          fail(FAILED, "the service returned an empty answer", "server_error", "empty_answer");
          return true;
        }
        if (stream) {
          const tail = delta(sent, answer);
          if (tail) sse(chunk(id, p.service, created, { content: tail }));
          sse(chunk(id, p.service, created, {}, "stop"));
          res.end("data: [DONE]\n\n");
        } else {
          res.setHeader("X-Modu-Thread", m.reply.url ?? "");
          json(res, 200, completion(id, p.service, created, answer));
        }
        return true;
      },
    );
    // Client gave up: stop listening. The service may still finish the answer in its thread.
    res.on("close", () => {
      if (!ended) end();
    });
  });
}
