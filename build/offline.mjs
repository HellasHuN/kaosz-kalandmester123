import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

export function offlineBuild() {
  return {
    name: "kaosz-offline",
    apply: "build",
    async writeBundle({ dir }) {
      const files = (await readdir(dir, { recursive: true, withFileTypes: true }))
        .filter((entry) => entry.isFile() && entry.name !== "offline-sw.js")
        .map((entry) => resolve(entry.parentPath, entry.name).slice(resolve(dir).length + 1))
        .sort();
      const hash = createHash("sha256");
      const template = await readFile(new URL("./offline-sw.txt", import.meta.url), "utf8");
      hash.update(template);
      for (const file of files) {
        hash.update(file);
        hash.update(await readFile(resolve(dir, file)));
      }
      const worker = template.replace("__BUILD_VERSION__", hash.digest("hex").slice(0, 16))
        .replace("__PRECACHE_FILES__", JSON.stringify(files));
      await writeFile(resolve(dir, "offline-sw.js"), worker);
    },
  };
}
