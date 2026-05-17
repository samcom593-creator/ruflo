type Level = "info" | "warn" | "error" | "debug";

const ICONS: Record<Level, string> = {
  info: "[i]",
  warn: "[!]",
  error: "[x]",
  debug: "[.]",
};

const isDebug = process.env.PRINTER_DEBUG === "1";

function log(level: Level, msg: string, extra?: unknown): void {
  if (level === "debug" && !isDebug) return;
  const stamp = new Date().toISOString();
  const line = `${stamp} ${ICONS[level]} ${msg}`;
  if (level === "error") console.error(line);
  else console.log(line);
  if (extra !== undefined && isDebug) {
    console.log(JSON.stringify(extra, null, 2));
  }
}

export const logger = {
  info: (msg: string, extra?: unknown) => log("info", msg, extra),
  warn: (msg: string, extra?: unknown) => log("warn", msg, extra),
  error: (msg: string, extra?: unknown) => log("error", msg, extra),
  debug: (msg: string, extra?: unknown) => log("debug", msg, extra),
};
