// JV-2 (2.2): before the API tests, start the compiled app against jarvis_test; after them, clean up and stop it
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import { loadTestEnv } from "../support/testDatabase";
import { API_PORT, API_URL, db, deleteLeftoverTestUsers } from "./helpers";

const STARTUP_TIMEOUT_MS = 60_000;
const NEXT_BIN = "node_modules/next/dist/bin/next";

// True if something already answers on the port. The tests must never talk to another app
// (for example a manual `next start` that uses the development database).
function portAnswers(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function waitUntilReady(app: ChildProcess, output: () => string): Promise<void> {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (app.exitCode !== null) throw new Error(`The app stopped while starting:\n${output()}`);
    try {
      // Any HTTP answer means the app is up (without a session this one is a 401)
      await fetch(`${API_URL}/api/auth/me`);
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`The app did not answer within ${STARTUP_TIMEOUT_MS / 1000} s:\n${output()}`);
}

function stop(app: ChildProcess): Promise<void> {
  if (app.exitCode !== null) return Promise.resolve();
  return new Promise((resolve) => {
    app.once("exit", () => resolve());
    app.kill();
  });
}

export default async function setup() {
  // The brake: the app only starts if .env.test points to a local "*_test" database
  const testEnv = loadTestEnv();

  if (!existsSync(".next/BUILD_ID")) throw new Error("No compiled app: run `npm run build` first");
  if (await portAnswers(API_PORT)) {
    throw new Error(`Port ${API_PORT} is already in use: close that app before running the API tests`);
  }

  // Variables passed here win over .env (Next 16 docs: process.env is read first)
  const app = spawn(process.execPath, [NEXT_BIN, "start", "-p", String(API_PORT), "-H", "127.0.0.1"], {
    env: { ...process.env, ...testEnv, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });

  // Keep the start-up log to explain a failure; let server errors (console.error in a route) show up
  let log = "";
  app.stdout?.on("data", (chunk) => (log += chunk));
  app.stderr?.on("data", (chunk) => {
    log += chunk;
    process.stderr.write(chunk);
  });

  try {
    await waitUntilReady(app, () => log);
  } catch (error) {
    await stop(app);
    throw error;
  }

  return async () => {
    try {
      const left = await deleteLeftoverTestUsers();
      if (left > 0) console.warn(`API tests: deleted ${left} test user(s) left behind`);
    } finally {
      await db.$disconnect();
      await stop(app);
    }
  };
}
