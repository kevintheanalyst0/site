// Copies the sample apps into demos/<id>/ (static files only, no tests or dev tools) so the site can open them,
// and makes the detail-sheet pictures from the screenshots the apps already carry. Re-run after a sample app changes.
import { cpSync, rmSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, basename } from "node:path";
import { fileURLToPath } from "node:url";

const SITE = fileURLToPath(new URL("../", import.meta.url));
const REPOS = join(SITE, "..");
const APPS = {
  reporte: { repo: "weekly-report", shots: ["02-reporte-desktop"] },
  cobranza: { repo: "collections-reminders", shots: ["02-resumen-desktop", "03-cliente-y-mensaje-desktop"] },
  cuadre: { repo: "bank-reconciliation", shots: ["02-resumen-desktop", "03-detalle-desktop"] },
  tablero: { repo: "dashboards", shots: [] },   // its detail pictures and video are phone mock-ups made by tools/make-phone-media.mjs
  pedidos: { repo: "purchase-orders", shots: ["02-pedidos-desktop", "04-avisos-desktop"] },
  listas: { repo: "clean-lists", shots: ["02-revisar-desktop", "03-lista-maestra-desktop"] },
  comisiones: { repo: "commissions", shots: ["02-resumen-desktop", "03-estado-desktop"] },
  aviso: { repo: "expiry-alerts", shots: ["02-que-vence-desktop", "04-correo-desktop"] },
};
mkdirSync(join(SITE, "media/detail"), { recursive: true });
const versions = [];
for (const [id, { repo, shots }] of Object.entries(APPS)) {
  const src = join(REPOS, repo), dest = join(SITE, "demos", id);
  rmSync(dest, { recursive: true, force: true }); mkdirSync(dest, { recursive: true });
  cpSync(join(src, "index.html"), join(dest, "index.html"));
  cpSync(join(src, "app"), join(dest, "app"), { recursive: true, filter: (p) => !/selftest/.test(basename(p)) });
  cpSync(join(src, "src"), join(dest, "src"), { recursive: true });
  cpSync(join(src, "data"), join(dest, "data"), { recursive: true });
  mkdirSync(join(dest, "kit"), { recursive: true });
  cpSync(join(src, "kit/src"), join(dest, "kit/src"), { recursive: true });
  cpSync(join(src, "kit/vendor"), join(dest, "kit/vendor"), { recursive: true });
  let commit = "unknown";
  try { commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: src }).toString().trim(); } catch { /* not a checkout */ }
  versions.push(`${id}: ${repo} ${commit}`);
  shots.forEach((name, i) => {
    const png = join(src, "demo/screenshots", `${name}.png`);
    if (!existsSync(png)) throw new Error(`missing ${png}`);
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", png, "-q:v", "3", join(SITE, "media/detail", `${id}-${i + 1}.jpg`)]);
  });
  console.log("copied", id, `(${repo} ${commit})`);
}
writeFileSync(join(SITE, "demos/VERSIONS.txt"), versions.join("\n") + "\n");
