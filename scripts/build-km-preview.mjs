import {rename} from "node:fs/promises";
import {resolve} from "node:path";
import {build} from "vite";

const outDir=resolve(process.argv[2]??"dist-km-preview");
await build({publicDir:false,build:{outDir,emptyOutDir:true,rolldownOptions:{input:resolve("km-preview.html")}}});
await rename(resolve(outDir,"km-preview.html"),resolve(outDir,"index.html"));
