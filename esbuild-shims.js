// Polyfills for Node.js APIs in browser environment
import { Buffer } from "buffer";

globalThis.Buffer = Buffer;
