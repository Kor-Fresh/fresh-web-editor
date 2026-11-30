import { readFile, writeFile, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (name) => readFile(new URL(name, root), 'utf8');
const [html, css, javascript] = await Promise.all(['index.html', 'editor.css', 'editor.js'].map(read));
const embedded = html
	.replace('<link rel="stylesheet" href="editor.css" />', () => '<style>' + css + '</style>')
	.replace(
		'<script defer src="editor.js"></script>',
		() => '<script>' + javascript.replace(/<\/script/gi, '<\\/script') + '</script>',
	);
if (!embedded.includes('<style>') || !embedded.includes('<script>')) throw new Error('편집기 화면에 스크립트와 스타일을 포함하지 못했습니다.');
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/document.js', root), 'export default ' + JSON.stringify(embedded) + ';\n');
