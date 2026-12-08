// 32-bit builds are gone, so the app's own arch is the one to fetch
// broth packages for. An x64 build under emulation on an arm64 OS wants
// x64 packages too
export function arch(): string {
  return process.arch;
}
