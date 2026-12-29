const platforms: Record<string, string> = {
  linux: "linux",
  darwin: "macos",
  win32: "windows",
};
export const targets = Object.values(platforms).flatMap((os) => [
  os + "-x64",
  os + "-arm64",
]);

const host = platforms[process.platform] ?? process.platform;
export const nativeTarget = host + "-" + process.arch;

export function executable(target: string) {
  return (
    "siva-sh-lite-" + target + (target.startsWith("windows-") ? ".exe" : "")
  );
}
