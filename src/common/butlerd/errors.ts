import { RequestError } from "@itchio/butlerd";
import { levels, LogEntry } from "common/logger";
import { formatDate, DATE_FORMAT } from "common/format/datetime";

export function asError(e: unknown): Error {
  if (e instanceof Error) {
    return e;
  }
  if (isPlainError(e)) {
    const err = new Error(e.message) as RequestError;
    if (typeof e.stack === "string") {
      err.stack = e.stack;
    }
    if (e.rpcError) {
      err.rpcError = e.rpcError;
    }
    return err;
  }
  return new Error(String(e));
}

export interface PlainError {
  message: string;
  stack?: string;
  rpcError?: RequestError["rpcError"];
}

function isPlainError(e: unknown): e is PlainError {
  return (
    typeof e === "object" &&
    e !== null &&
    typeof (e as PlainError).message === "string"
  );
}

// an Error sent to another process only keeps its name, message and stack
export function toPlainError(e: unknown): PlainError {
  const re = asRequestError(e);
  const rpcError = re ? re.rpcError : undefined;

  let message = asError(e).message;
  if (!isPlainError(e) && rpcError) {
    message = rpcError.message;
  }

  // a stack made up here would point at this code, not at the failure
  let stack: string | undefined;
  if (typeof e === "object" && e !== null) {
    const s = (e as { stack?: unknown }).stack;
    if (typeof s === "string") {
      stack = s;
    }
  }
  return { message, stack, rpcError };
}

export function asRequestError(e: unknown): RequestError | null {
  if (typeof e !== "object" || e === null) {
    return null;
  }
  const re = e as RequestError;
  if (re.rpcError) {
    return re;
  }
  return null;
}

export function getRpcErrorData(e: unknown): RequestError["rpcError"]["data"] {
  const re = asRequestError(e);
  if (re && re.rpcError && re.rpcError.data) {
    return re.rpcError.data;
  }
  return undefined;
}

export function isInternalError(e: unknown): boolean {
  const re = asRequestError(e);

  if (!re) {
    return true;
  }

  if (re.rpcError.code < 0) {
    return true;
  }
  return false;
}

export function getErrorMessage(e: unknown): string {
  const re = asRequestError(e);
  if (re && re.rpcError.message) {
    // use just the json-rpc message if possible
    return re.rpcError.message;
  }
  return asError(e).message || "Unknown error";
}

export function getErrorCode(e: unknown): unknown {
  if (typeof e === "object" && e !== null && "code" in e) {
    return e.code;
  }
  return undefined;
}

export function getErrorStack(e: unknown): string {
  if (!e) {
    return "Unknown error";
  }

  const err = asError(e);
  // asError makes up a stack for what isn't an Error, which would point here
  const ownStack =
    typeof e === "object" && e !== null
      ? (e as { stack?: unknown }).stack
      : undefined;
  let errorStack = (typeof ownStack === "string" && ownStack) || err.message;

  const re = asRequestError(e);
  if (re) {
    const ed = getRpcErrorData(e);
    if (ed && ed.stack) {
      // use golang stack if available
      errorStack = ed.stack;
    } else if (re.message) {
      // or just message
      errorStack = re.message;
    }
  }
  return errorStack || "Unknown error";
}

export function mergeLogAndError(log: string, e: unknown): string {
  let formattedLog = "";
  if (log) {
    let lines = log.split("\n");
    for (let line of lines) {
      line = line.trim();
      let fallback = false;
      try {
        const obj = JSON.parse(line) as LogEntry;
        if (obj.msg) {
          let date = formatDate(new Date(obj.time), "en-US", DATE_FORMAT);
          let level = levels[obj.level];
          let { msg } = obj;
          formattedLog += `${date} [${level}] ${msg}\n`;
        } else {
          fallback = true;
        }
      } catch (e) {
        fallback = true;
      }

      if (fallback) {
        formattedLog += `${line}\n`;
      }
    }
  }

  return `${formattedLog}\n\nError stack:\n${getErrorStack(e)}\n`;
}
