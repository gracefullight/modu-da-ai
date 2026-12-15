import path from "node:path";
// Headless shell lacks extension APIs. Test built scripts with a local tab transport.
export async function shell(ctx, dir) {
  const pages = new Map();
  let index = 0;
  await ctx.exposeFunction("newTab", async ({ url }) => {
    const id = ++index;
    const tab = await ctx.newPage();
    pages.set(id, tab);
    tab.on("close", () => pages.delete(id));
    await tab.goto(url);
    await tab.addScriptTag({ path: path.join(dir, "bridge.js") });
    return { id };
  });
  await ctx.exposeFunction("listTabs", () => [...pages.keys()].map((id) => ({ id })));
  await ctx.exposeFunction("sendTo", async (id, msg) => {
    const tab = pages.get(id);
    if (!tab) throw Error("tab closed");
    return tab.evaluate((m) => new Promise((resolve) => window.handle(m, {}, resolve)), msg);
  });
  await ctx.addInitScript(() => {
    window.chrome ??= {};
    window.chrome.runtime = {
      id: "test",
      onMessage: {
        addListener(cb) {
          window.handle = cb;
        },
      },
    };
    window.chrome.tabs = {
      query: window.listTabs,
      create: window.newTab,
      sendMessage: window.sendTo,
    };
  });
  await ctx.route("https://extension.test/**", (route) => {
    const file = new URL(route.request().url()).pathname;
    return route.fulfill({ path: path.join(dir, file) });
  });
}
