import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import nunjucks from 'nunjucks';
import sharp from 'sharp';
import { profile } from '../content/profile.mjs';

const root = resolve(import.meta.dirname, '..');
const dist = join(root, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(join(root, 'site'), dist, { recursive: true });
const imageDir = join(dist, 'assets/images');
const sizes = {};
// Flat figures and text pages are usually smaller near-lossless; maps are smaller lossy. Keep the smaller one.
async function encode(path, width) {
  const image = sharp(path).resize({ width, withoutEnlargement: true });
  const options = [{ quality: 80, effort: 6 }, { nearLossless: true, quality: 40, effort: 6 }];
  const results = await Promise.all(options.map(o => image.clone().webp(o).toBuffer({ resolveWithObject: true })));
  return results[0].data.length <= results[1].data.length ? results[0] : results[1];
}
for (const file of await readdir(imageDir)) {
  if (!file.endsWith('.png')) continue;
  const name = file.slice(0, -4);
  // Large copy for retina screens and click-through; 800px copy for everyone else.
  const large = name === 'saange-tamang' ? 344 : 1400;
  const { data, info } = await encode(join(imageDir, file), large);
  await writeFile(join(imageDir, name + '.webp'), data);
  sizes[name] = { width: info.width, height: info.height };
  if (large > 800) await writeFile(join(imageDir, name + '-800.webp'), (await encode(join(imageDir, file), 800)).data);
  await rm(join(imageDir, file));
}
const fontDir = join(dist, 'assets/fonts');
await mkdir(fontDir, { recursive: true });
for (const family of ['public-sans', 'newsreader']) {
  const directory = join(root, 'node_modules/@fontsource-variable', family);
  const file = family + '-latin-wght-normal.woff2';
  await cp(join(directory, 'files', file), join(fontDir, file));
  await cp(join(directory, 'LICENSE'), join(fontDir, family + '-LICENSE.txt'));
}
const env = nunjucks.configure(join(root, 'templates'), { autoescape: true, throwOnUndefined: true });
const citation = `@unpublished{tamang2026handover,
  author = {Tamang, Saange and Kandel, Sulav},
  title = {${profile.paperTitle}},
  year = {2026},
  note = {${profile.paperCitationNote}},
  doi = {${profile.paperDoi}},
  url = {https://doi.org/${profile.paperDoi}}
}
`;
// Inline the small stylesheet so the first paint needs no second request.
const css = (await readFile(join(root, 'site/assets/style.css'), 'utf8')).trim();
await rm(join(dist, 'assets/style.css'));
const pages = [
  { template: 'home.njk', file: 'index.html', path: '/', title: 'Saange Tamang | Wireless Communications & AI/ML', nav: 'home', description: 'Saange Tamang, an engineering graduate from Nepal researching reliable decisions in wireless systems: cellular handover, load balancing and measurement-efficient mmWave beam selection.' },
  { template: 'research.njk', file: 'research/index.html', path: '/research/', title: 'Research | Saange Tamang', nav: 'research', description: 'Graph attention and Double DQN for cellular handover, plus ongoing research on power-aware conformal risk control for mmWave beam prediction under deployment shift.' },
  { template: 'projects.njk', file: 'projects/index.html', path: '/projects/', title: 'Projects | Saange Tamang', nav: 'projects', description: 'Projects by Saange Tamang in wireless communications, AI agents, search, video processing and software development.' },
  { template: 'cv.njk', file: 'cv/index.html', path: '/cv/', title: 'Curriculum Vitae | Saange Tamang', nav: 'cv', description: 'Academic CV, research experience, telecommunications internship, technical preparation, and verified course credentials.' },
  { template: '404.njk', file: '404.html', path: '/404.html', title: 'Page not found | Saange Tamang', nav: '', description: 'Return to Saange Tamang’s academic website.' }
];
for (const page of pages) {
  const target = join(dist, page.file);
  await mkdir(resolve(target, '..'), { recursive: true });
  await writeFile(target, env.render(page.template, { profile, page, sizes, citation, css }));
}
await writeFile(join(dist, '.nojekyll'), '');
await writeFile(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + profile.url + '/sitemap.xml\n');
const urls = pages.filter(p => p.nav).map(p => '  <url><loc>' + profile.url + p.path + '</loc></url>').join('\n');
await writeFile(join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n');
await writeFile(join(dist, 'assets/documents/handover-study.bib'), citation);
const socialSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#ffffff"/><rect x="84" y="84" width="5" height="72" fill="#883a35"/><text x="118" y="132" font-family="Arial,sans-serif" font-size="23" letter-spacing="3" fill="#883a35">REGISTERED ENGINEER · TRIBHUVAN UNIVERSITY</text><text x="84" y="280" font-family="Georgia,serif" font-size="78" fill="#27231f">Saange Tamang</text><text x="84" y="366" font-family="Arial,sans-serif" font-size="31" fill="#883a35">Electronics, Communication &amp; Information Engineering</text><path d="M84 442H1116" stroke="#dedad3"/><text x="84" y="512" font-family="Arial,sans-serif" font-size="26" fill="#665f58">Wireless communications · Radio access networks · AI/ML</text></svg>';
await sharp(Buffer.from(socialSvg)).png().toFile(join(dist, 'assets/images/social-preview.png'));
console.log('Built ' + pages.length + ' static pages, optimized figures, local fonts, sitemap, and citation.');
