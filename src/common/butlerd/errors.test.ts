import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { RequestError } from "@itchio/butlerd";
import {
  asError,
  getErrorStack,
  getRpcErrorData,
  isInternalError,
  toPlainError,
} from "common/butlerd/errors";

const requestError = (code: number) => {
  const e = new Error("JSON-RPC error") as RequestError;
  e.rpcError = {
    code,
    message: "The disk is full.",
    data: { stack: "go stack", butlerVersion: "v15" },
  };
  return e;
};

describe("toPlainError", () => {
  it("keeps the rpc error across a structured clone", () => {
    const sent = structuredClone(toPlainError(requestError(3003)));
    assert.equal(isInternalError(sent), false);
    assert.equal(getErrorStack(sent), "go stack");
    assert.equal(getRpcErrorData(sent)?.butlerVersion, "v15");
  });

  it("keeps the message and stack of a plain error", () => {
    const e = new Error("boom");
    const sent = structuredClone(toPlainError(e));
    assert.equal(isInternalError(sent), true);
    assert.equal(getErrorStack(sent), e.stack);
  });

  it("is still a request error after asError", () => {
    const e = asError(structuredClone(toPlainError(requestError(3003))));
    assert.equal(isInternalError(e), false);
    assert.equal(getErrorStack(e), "go stack");
  });

  it("keeps a stack when the object has none", () => {
    assert.match(asError({ message: "boom" }).stack ?? "", /boom/);
  });

  it("does not make up a stack", () => {
    const sent = toPlainError({ message: "boom" });
    assert.equal(sent.stack, undefined);
    assert.equal(getErrorStack(sent), "boom");
  });

  it("takes the message from the rpc error when there is no other", () => {
    const rpcError = { code: 3003, message: "The disk is full." };
    assert.equal(toPlainError({ rpcError }).message, "The disk is full.");
  });

  it("takes an object with only a message and stack", () => {
    const sent = toPlainError({ message: "boom", stack: "the stack" });
    assert.equal(getErrorStack(sent), "the stack");
  });
});
