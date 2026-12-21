import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
const SOURCES = process.env.VIDEO_SOURCES ?? 'C:/Personal/Career/portfolio/_upwork';
const OUT = 'public/videos';

const VIDEOS = [
  { slug: 'saggar', source: '01-saggar', cardStart: 3 },
  { slug: 'loosenut', source: '02-loosenut', cardStart: 4.5 },
  { slug: 'glut', source: '03-glut', cardStart: 4.25 },
  { slug: 'kain-studio', source: '04-kain', cardStart: 3 },
  { slug: 'underkeel', source: '05-underkeel', cardStart: 0 },
  { slug: 'hollin', source: '06-hollin', cardStart: 0 },
  { slug: 'hirple', source: '07-hirple', cardStart: 0 },
];

const H264 = ['-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart'];

function encode(args) {
  execFileSync(FFMPEG, ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
}

const args = process.argv.slice(2);
const cardsOnly = args.includes('--cards');
const only = args.filter((arg) => !arg.startsWith('--'));
for (const { slug, source, cardStart } of VIDEOS) {
  if (only.length && !only.includes(slug)) continue;
  const input = join(SOURCES, source, 'upload', '01-video.mp4');
  if (!existsSync(input)) throw new Error(`Missing source video: ${input}`);
  const full = join(OUT, `${slug}.mp4`);
  const card = join(OUT, `${slug}-card.mp4`);
  if (!cardsOnly) encode(['-i', input, '-vf', 'scale=1920:-2:flags=lanczos', ...H264, '-preset', 'slow', '-crf', '33', full]);
  encode(['-ss', String(cardStart), '-t', '10', '-i', input, '-vf', 'scale=1280:-2:flags=lanczos', ...H264, '-preset', 'veryslow', '-crf', '33', '-maxrate', '450k', '-bufsize', '900k', card]);
  console.log(`${slug}: full ${Math.round(statSync(full).size / 1024)} KB, card ${Math.round(statSync(card).size / 1024)} KB`);
}
