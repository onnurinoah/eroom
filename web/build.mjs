// 원본 페이지(web/page.html) + 문과 목소리 층 → public/ . 3D 코드는 src/main.js.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {buildSync} from 'esbuild';
const rd = f => fs.readFileSync(new URL('./' + f, import.meta.url), 'utf8');
buildSync({entryPoints: ['src/main.js'], bundle: true, format: 'iife', target: 'es2020', minifyWhitespace: true, minifySyntax: true, charset: 'utf8', loader: {'.bin': 'binary', '.webp': 'dataurl'}, outfile: 'public/app.js', logLevel: 'warning'});
buildSync({entryPoints: ['web/cloud.js'], bundle: false, target: 'es2020', charset: 'utf8', outfile: 'public/cloud.js', logLevel: 'warning'});
const ver = f => f + '?v=' + createHash('sha256').update(fs.readFileSync('public/' + f)).digest('hex').slice(0, 10);
let h = rd('page.html'); const sw = (a, b) => { if (h.split(a).length !== 2) throw new Error('자리를 찾지 못함: ' + String(a).slice(0, 60)); h = h.replace(a, () => b); };
h = h.replace(/<script type="module">[\s\S]*?<\/script>\n?/, '').replace(/<meta name="claude:search"[^>]*>\n?/, '<meta name="robots" content="noindex">\n');
sw('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="description" content="이름만 적고 들어와 함께 걷고, 말하고, 화면을 보는 에듀센터 3D 공간">\n<meta property="og:title" content="에듀센터 3D 공간">');
sw('이 화면은 편집 권한이 있는 분에게만 보여요.', '이 화면은 인도자에게만 보여요.');
sw('</section>', rd('cloud.html') + '</section>\n' + rd('door.html'));
sw('<script src="app.js"></script>', `<script src="${ver('cloud.js')}"></script>\n<script src="${ver('app.js')}"></script>`);
fs.writeFileSync('public/index.html', h);
fs.writeFileSync('public/_headers', '/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(self), geolocation=(), microphone=(self), display-capture=(self)\n/app.js\n  Cache-Control: public, max-age=31536000, immutable\n/cloud.js\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log('public/', fs.readdirSync('public').map(f => f + ' ' + (fs.statSync('public/' + f).size / 1024 | 0) + 'KB').join(', '));
