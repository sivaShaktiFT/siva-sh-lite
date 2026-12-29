import { mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { readLibrary } from "./data/snapshot";
import { buildBundle } from "./static/bundle";
import { executable, nativeTarget, targets } from "./targets";

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const target = args.length
  ? args[0]?.match(/^--target=(.+)$/)?.[1]
  : nativeTarget;
const selected =
  args[0] === "--all"
    ? targets
    : target && targets.includes(target)
      ? [target]
      : [];
if (!selected.length || args.length > 1) {
  console.error("Usage: bun compile [--all | --target=<platform>-<arch>]");
  console.error("Targets:", targets.join(", "));
  process.exit(args[0] === "--help" ? 0 : 1);
}

const root = join(import.meta.dir, "../..");
const bin = join(root, "bin");
const stage = await mkdtemp(join(root, ".lite-build-"));
try {
  // Build once for all architectures. Only the runtime varies by target.
  const library = readLibrary(join(root, "sangrah"));
  await buildBundle(library, join(stage, "public"));
  await mkdir(bin, { recursive: true });
  for (const name of selected) {
    const file = executable(name);
    // Bun's ahead-of-time compiler runs on the target machine. Cross builds
    // bundle the same server with Bun's runtime for the requested platform.
    const mode =
      name === nativeTarget
        ? "--aot"
        : "--target=bun-" + name.replace("macos-", "darwin-");
    const compiler = Bun.spawn(
      [
        process.execPath,
        "build",
        "--compile",
        mode,
        "--trim",
        "--no-compile-autoload-dotenv",
        "--no-compile-autoload-bunfig",
        "--asset",
        "public",
        "--outfile",
        file,
        join(import.meta.dir, "preview.ts"),
      ],
      { cwd: stage, stdout: "inherit", stderr: "inherit" },
    );
    if ((await compiler.exited) !== 0) throw Error("Failed to compile " + name);
    await rename(join(stage, file), join(bin, file));
    console.log("Built bin/" + file);
  }
} finally {
  await rm(stage, { recursive: true, force: true });
}
