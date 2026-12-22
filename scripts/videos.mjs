import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FFMPEG = process.env.FFMPEG ?? 'ffmpeg';
const SOURCES = process.env.VIDEO_SOURCES ?? 'C:/Personal/Career/portfolio/_upwork';
const PREVIEWS = 'C:/Personal/Career/portfolio/_tools/service-previews/out';
const OUT = 'public/videos';

const VIDEOS = [
  { slug: 'saggar', source: '01-saggar', cardStart: 3 },
  { slug: 'loosenut', source: '02-loosenut', cardStart: 4.5 },
  { slug: 'glut', source: '03-glut', cardStart: 4.25 },
  { slug: 'kain-studio', source: '04-kain', cardStart: 3 },
  { slug: 'underkeel', source: '05-underkeel', cardStart: 0 },
  { slug: 'hollin', source: '06-hollin', cardStart: 0 },
  { slug: 'hirple', source: '07-hirple', cardStart: 0 },
  { slug: 'basely', input: 'C:/Work/basely/design/video/out/basely-modules.mp4', cardStart: 0 },
  { slug: 'hiring-system', input: join(PREVIEWS, 'hiring-system.mp4'), cardStart: 0, cardLength: 12 },
  { slug: 'itel', input: join(PREVIEWS, 'itel.mp4'), cardStart: 0, cardLength: 12 },
  { slug: 'polaris', input: join(PREVIEWS, 'polaris.mp4'), cardStart: 0, cardLength: 12 },
  { slug: 'metalvlug', input: 'public/videos/metalvlug.mp4', phoneOnly: true },
];

const H264 = ['-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart'];

function encode(args) {
  execFileSync(FFMPEG, ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
}

const args = process.argv.slice(2);
const cardsOnly = args.includes('--cards');
const phoneOnly = args.includes('--phone');
const only = args.filter((arg) => !arg.startsWith('--'));
for (const video of VIDEOS) {
  const { slug } = video;
  if (only.length && !only.includes(slug)) continue;
  const input = video.input ?? join(SOURCES, video.source, 'upload', '01-video.mp4');
  if (!existsSync(input)) throw new Error(`Missing source video: ${input}`);
  const full = join(OUT, `${slug}.mp4`);
  const card = join(OUT, `${slug}-card.mp4`);
  const phone = join(OUT, `${slug}-phone.mp4`);
  const sizes = [];
  if (!cardsOnly) {
    encode(['-i', input, '-vf', "scale='min(1280,iw)':-2:flags=lanczos", ...H264, '-preset', 'slow', '-crf', '31', phone]);
    sizes.push(`phone ${Math.round(statSync(phone).size / 1024)} KB`);
  }
  if (!cardsOnly && !phoneOnly && !video.phoneOnly) {
    encode(['-i', input, '-vf', 'scale=1920:-2:flags=lanczos', ...H264, '-preset', 'slow', '-crf', '33', full]);
    sizes.push(`full ${Math.round(statSync(full).size / 1024)} KB`);
  }
  if (!phoneOnly && !video.phoneOnly) {
    encode(['-ss', String(video.cardStart), '-t', String(video.cardLength ?? 10), '-i', input, '-vf', 'scale=1280:-2:flags=lanczos', ...H264, '-preset', 'veryslow', '-crf', '33', '-maxrate', '450k', '-bufsize', '900k', card]);
    sizes.push(`card ${Math.round(statSync(card).size / 1024)} KB`);
  }
  console.log(`${slug}: ${sizes.join(', ')}`);
}
