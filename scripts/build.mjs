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
for (const file of await readdir(imageDir)) {
  if (!file.endsWith('.png')) continue;
  const name = file.slice(0, -4);
  const { data, info } = await sharp(join(imageDir, file))
    .resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 88 }).toBuffer({ resolveWithObject: true });
  await writeFile(join(imageDir, name + '.webp'), data);
  sizes[name] = { width: info.width, height: info.height };
  await rm(join(imageDir, file));
}
const fontDir = join(dist, 'assets/fonts');
await mkdir(fontDir, { recursive: true });
for (const family of ['source-serif-4', 'source-sans-3']) {
  for (const weight of [400, 600]) {
    const file = family + '-latin-' + weight + '-normal.woff2';
    await cp(join(root, 'node_modules/@fontsource', family, 'files', file), join(fontDir, file));
  }
  await cp(join(root, 'node_modules/@fontsource', family, 'LICENSE'), join(fontDir, family + '-LICENSE.txt'));
}
const env = nunjucks.configure(join(root, 'templates'), { autoescape: true, throwOnUndefined: true });
const citation = `@unpublished{tamang2026handover,
  author = {Tamang, Saange and Kandel, Sulav},
  title = {${profile.paperTitle}},
  year = {2026},
  note = {${profile.paperCitationNote}},
  url = {${profile.url}/assets/documents/handover-study.pdf}
}
`;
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
  await writeFile(target, env.render(page.template, { profile, page, sizes, citation }));
}
await writeFile(join(dist, '.nojekyll'), '');
await writeFile(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + profile.url + '/sitemap.xml\n');
const urls = pages.filter(p => p.nav).map(p => '  <url><loc>' + profile.url + p.path + '</loc></url>').join('\n');
await writeFile(join(dist, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>\n');
await writeFile(join(dist, 'assets/documents/handover-study.bib'), citation);
const socialSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#fcfbf8"/><rect x="84" y="84" width="5" height="72" fill="#4f685a"/><text x="118" y="132" font-family="Arial,sans-serif" font-size="23" letter-spacing="3" fill="#4f685a">LICENSED ENGINEER · TRIBHUVAN UNIVERSITY</text><text x="84" y="280" font-family="Georgia,serif" font-size="78" fill="#26312c">Saange Tamang</text><text x="84" y="366" font-family="Arial,sans-serif" font-size="31" fill="#4f685a">Electronics, Communication &amp; Information Engineering</text><path d="M84 442H1116" stroke="#e1e2da"/><text x="84" y="512" font-family="Arial,sans-serif" font-size="26" fill="#66716a">Wireless communications · Radio access networks · AI/ML</text></svg>';
await sharp(Buffer.from(socialSvg)).png().toFile(join(dist, 'assets/images/social-preview.png'));
console.log('Built ' + pages.length + ' static pages, optimized figures, local fonts, sitemap, and citation.');
