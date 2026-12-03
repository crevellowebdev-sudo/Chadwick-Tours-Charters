import fs from "node:fs/promises";
import path from "node:path";
import ts from "typescript";

// Reuse the application metadata to give non-JavaScript social crawlers unique route heads.
const source = await fs.readFile("src/data.ts", "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
});
const { pageMeta, company } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`
);
const template = (await fs.readFile("dist/index.html", "utf8")).replace(
  /(<link\s+rel="icon"\s+href=")\.\//,
  "$1/",
);
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
for (const [route, meta] of Object.entries(pageMeta)) {
  const url = `${company.website}${route}`;
  const html = template
    .replace(/<title>.*?<\/title>/, `<title>${escape(meta.title)}</title>`)
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*/,
      `$1${escape(meta.description)}`,
    )
    .replace(
      /(<meta\s+property="og:title"\s+content=")[^"]*/,
      `$1${escape(meta.title)}`,
    )
    .replace(
      /(<meta\s+property="og:description"\s+content=")[^"]*/,
      `$1${escape(meta.description)}`,
    )
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*/, `$1${url}`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*/, `$1${url}`);
  const directory = path.join("dist", route);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, "index.html"), html);
}
console.log(
  "Generated five static route documents with unique SEO and social metadata.",
);
