import path from "path";
import { fileURLToPath } from "url";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Public assets keep their filenames in Vite. Version them by content so replacing
// a photo or video also changes the URL requested by returning visitors.
function mediaVersions(directory: string, prefix = ""): Record<string, string> {
  const versions: Record<string, string> = {};
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    const url = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) Object.assign(versions, mediaVersions(file, url));
    else if (/\.(png|jpe?g|webp|avif|gif|svg|mp4|webm)$/i.test(entry.name)) {
      versions[url] = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16);
    }
  }
  return versions;
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  define: {
    __MEDIA_VERSIONS__: JSON.stringify(command === "build" ? mediaVersions(path.join(__dirname, "public")) : {}),
  },
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
}));
