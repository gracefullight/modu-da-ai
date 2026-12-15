// Service worker for the opt-in API build (`bun run build:api`). The store build uses worker.ts.
import "@/worker";
import { connect } from "@/gateway";

chrome.runtime.onStartup.addListener(connect);
chrome.runtime.onInstalled.addListener(connect);
connect();
