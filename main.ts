// Twinlight Atelier hand-in program (Node 22, standard library only).
// The playable game is the static site under game/: open game/index.html in
// a desktop browser and it runs fully offline, no network calls and no
// external assets. Six hand-drawn canvas scenes are each painted twice from
// one drawing routine, the second painting carrying a small set of quiet
// alterations; the player rings every difference before hearts or the
// clock run out. This program stages game/ and screenshots/ into the
// output directory (MAKEFUN_OUTPUT_DIR locally, /output when judged) and
// writes dossier.json with the kit's vendored buildDossier, the summary
// the judge reads. It refuses to stage a broken hand-in: a missing game
// entry page or an empty screenshots folder fails loudly instead of
// shipping a dossier that points at nothing.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

if (!existsSync(join(gameDir, 'index.html'))) {
  console.error('Twinlight Atelier: game/index.html is missing, nothing to hand in');
  process.exit(1);
}

const shotNames = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
if (shotNames.length === 0) {
  console.error('Twinlight Atelier: screenshots/ holds no PNG or JPEG stills');
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
for (const name of shotNames) {
  cpSync(join(shotsDir, name), join(out, 'screenshots', name));
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(
    `Twinlight Atelier: game/, ${shotNames.length} screenshot(s) (${shotNames.join(', ')}) ` +
      `and dossier.json written to ${out}`,
  );
} catch (err) {
  console.error('Twinlight Atelier: dossier refused —', err instanceof Error ? err.message : err);
  process.exitCode = 1;
}
