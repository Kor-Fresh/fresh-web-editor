'use strict';
const $ = (id) => document.getElementById(id);
const editor = $('body'),
	panel = $('panel'),
	fields = $('fields');
const embedded = window.frameElement?.hasAttribute('srcdoc');
const draftId = window.frameElement?.dataset.draftKey;
const draftKey = embedded ? (draftId ? 'korean-editor.draft.' + draftId : null) : 'erp.proposal-editor.preview.v1';
const actions = new Map();
let savedRange,
	cellStart,
	targetRect,
	composing = false,
	dirty = false;
const status = (message) => {
	$('status').textContent = message;
};
const escapeText = (value) =>
	String(value).replace(
		/[&<>"']/g,
		(c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
	);
const allowedTags = new Set(
	'p div br span strong b em i u s strike sub sup h1 h2 h3 h4 ul ol li blockquote pre code a figure figcaption img video audio table colgroup col thead tbody tfoot tr td th caption hr details summary time font'.split(
		' ',
	),
);
const allowedStyles = new Set(
	'font-family font-size font-weight font-style text-align text-decoration text-decoration-line color background-color line-height margin-left padding-left list-style-type vertical-align width height border border-color border-width border-style border-top border-right border-bottom border-left border-collapse'.split(
		' ',
	),
);
function validUrl(raw, media = false) {
	if (!raw) return '';
	if (!media && /^#[\w가-힣-]+$/.test(raw)) return raw;
	try {
		const url = new URL(raw);
		return (media ? ['https:', 'http:'] : ['https:', 'http:', 'mailto:', 'tel:']).includes(url.protocol)
			? url.href
			: '';
	} catch {
		return '';
	}
}
function clean(html) {
	const template = document.createElement('template');
	template.innerHTML = html;
	function copy(node) {
		if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.data);
		if (
			node.nodeType !== Node.ELEMENT_NODE ||
			/^(script|style|title|meta|base|link|iframe|object|embed|svg|math|template|head)$/i.test(node.localName)
		)
			return document.createDocumentFragment();
		const tag = node.localName,
			out = allowedTags.has(tag) ? document.createElement(tag) : document.createDocumentFragment();
		if (out.nodeType === Node.ELEMENT_NODE) {
			for (const key of allowedStyles) {
				const value = node.style?.getPropertyValue(key);
				if (value && !/[()]/.test(value.replace(/rgba?\([\d\s.,%]+\)/g, ''))) out.style.setProperty(key, value);
			}
			if (tag === 'th' && ['row', 'col'].includes(node.scope)) out.scope = node.scope;
			if (tag === 'a') {
				const url = validUrl(node.getAttribute('href'));
				if (url) out.setAttribute('href', url);
			}
			if (['img', 'audio', 'video'].includes(tag)) {
				const src = node.getAttribute('src') || '';
				if (tag === 'img' && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(src))
					out.src = src;
				else if (validUrl(src, true)) out.src = validUrl(src, true);
				if (tag === 'img') {
					if (['small', 'document', 'full'].includes(node.dataset.size)) out.dataset.size = node.dataset.size;
					if (['left', 'center', 'right'].includes(node.dataset.align)) {
						out.dataset.align = node.dataset.align;
						out.style.display = 'block';
						out.style.marginInlineStart = node.dataset.align === 'left' ? '0' : 'auto';
						out.style.marginInlineEnd = node.dataset.align === 'right' ? '0' : 'auto';
					}
				}
				if (tag === 'img') out.alt = node.getAttribute('alt') || '';
				else out.controls = true;
			}
			for (const attr of ['colspan', 'rowspan', 'start', 'width', 'height', 'size'])
				if (/^\d{1,4}$/.test(node.getAttribute(attr) || '')) out.setAttribute(attr, node.getAttribute(attr));
			if (tag === 'font')
				for (const attr of ['color', 'face'])
					if (node.hasAttribute(attr)) out.setAttribute(attr, node.getAttribute(attr));
			if (['ltr', 'rtl'].includes(node.dir)) out.dir = node.dir;
			if (node.id && /^doc-[\w가-힣-]+$/.test(node.id)) out.id = node.id;
			if (tag === 'hr' && node.classList.contains('pagebreak')) out.className = 'pagebreak';
			if (tag === 'details') out.open = true;
		}
		for (const child of node.childNodes) out.append(copy(child));
		return out;
	}
	const result = document.createElement('div');
	for (const node of template.content.childNodes) result.append(copy(node));
	return result.innerHTML;
}
function remember() {
	const sel = getSelection();
	if (sel.rangeCount && editor.contains(sel.getRangeAt(0).commonAncestorContainer))
		savedRange = sel.getRangeAt(0).cloneRange();
}
function restore() {
	editor.focus();
	const sel = getSelection();
	if (!savedRange || !editor.contains(savedRange.commonAncestorContainer)) {
		savedRange = document.createRange();
		savedRange.selectNodeContents(editor);
		savedRange.collapse(false);
	}
	sel.removeAllRanges();
	sel.addRange(savedRange);
}
function changed() {
	dirty = true;
	const words = editor.innerText.trim();
	$('count').textContent = Array.from(words).length + '자 · ' + (words ? words.split(/\s+/).length : 0) + '어절';
	status('편집 중');
	remember();
	if (embedded && !composing)
		document.dispatchEvent(new CustomEvent('editor-change', { detail: clean(editor.innerHTML) }));
}
function command(name, value = null) {
	if (targetRect && cellStart?.isConnected && formatSelectedCells(name, value)) return;
	restore();
	document.execCommand(name, false, value);
	remember();
	changed();
}
function insert(html) {
	command('insertHTML', html);
}
function persist() {
	if (!draftKey || !dirty) return;
	try {
		localStorage.setItem(draftKey, clean(editor.innerHTML));
		dirty = false;
		status('브라우저에 임시저장됨');
	} catch {
		status('임시저장 공간이 부족합니다. 문서 저장을 이용하세요.');
	}
}
setInterval(() => {
	if (!composing) persist();
}, 30000);
addEventListener('pagehide', persist);
editor.addEventListener('compositionstart', () => (composing = true));
editor.addEventListener('compositionend', () => {
	composing = false;
	changed();
});
editor.addEventListener('input', changed);
editor.addEventListener('paste', (e) => {
	e.preventDefault();
	remember();
	const data = e.clipboardData;
	if (data.files.length) {
		image(data.files[0]);
		return;
	}
	const html = data.getData('text/html');
	if (html) insert(clean(html));
	else command('insertText', data.getData('text/plain'));
});
const dropLine = document.createElement('div');
dropLine.className = 'image-drop-line';
dropLine.setAttribute('aria-hidden', 'true');
dropLine.hidden = true;
document.body.append(dropLine);
const imageTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
function draggingImage(data) {
	return (
		Array.from(data.items).some((item) => item.kind === 'file' && (!item.type || imageTypes.includes(item.type))) ||
		(!data.items.length && Array.from(data.types).includes('Files'))
	);
}
// 가이드선과 실제 삽입 범위를 같은 문단 경계에서 계산한다.
function dropPosition(event) {
	const inner = event.target.closest?.('td,th,li');
	const host = inner && editor.contains(inner) ? inner : editor;
	const bounds = host.getBoundingClientRect(),
		style = getComputedStyle(host);
	const left = bounds.left + parseFloat(style.paddingLeft),
		right = bounds.right - parseFloat(style.paddingRight);
	const range = document.createRange();
	let lastBottom = null;
	for (const node of host.childNodes) {
		if (node.nodeType === Node.TEXT_NODE && !node.textContent.trim()) continue;
		range.selectNode(node);
		const rect = range.getBoundingClientRect();
		if (!rect.height) continue;
		if (event.clientY < rect.top + rect.height / 2) {
			range.collapse(true);
			return { range, left, right, y: lastBottom === null ? rect.top : (lastBottom + rect.top) / 2 };
		}
		lastBottom = rect.bottom;
	}
	range.selectNodeContents(host);
	range.collapse(false);
	return { range, left, right, y: lastBottom ?? bounds.top + parseFloat(style.paddingTop) };
}
editor.addEventListener('dragover', (event) => {
	event.preventDefault();
	if (!draggingImage(event.dataTransfer)) {
		dropLine.hidden = true;
		return;
	}
	event.dataTransfer.dropEffect = 'copy';
	const { left, right, y } = dropPosition(event);
	Object.assign(dropLine.style, { left: left + 'px', width: Math.max(0, right - left) + 'px', top: y + 'px' });
	dropLine.hidden = false;
});
editor.addEventListener('dragleave', (event) => {
	if (!editor.contains(event.relatedTarget)) dropLine.hidden = true;
});
document.addEventListener('dragend', () => {
	dropLine.hidden = true;
});
window.addEventListener('blur', () => {
	dropLine.hidden = true;
});
document.addEventListener(
	'drop',
	() => {
		dropLine.hidden = true;
	},
	true,
);
function readImage(file) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(pictureMarkup(reader.result, file.name));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(file);
	});
}
editor.addEventListener('drop', async (event) => {
	event.preventDefault();
	const data = event.dataTransfer;
	if (data.files.length) {
		const files = Array.from(data.files).filter((file) => imageTypes.includes(file.type));
		if (!files.length) return status('PNG, JPEG, WebP, GIF 이미지를 선택하세요.');
		const { range } = dropPosition(event);
		try {
			const pictures = await Promise.all(files.map(readImage));
			if (!editor.contains(range.commonAncestorContainer)) return;
			savedRange = range;
			insert(pictures.map((html) => '<figure>' + html + '</figure>').join(''));
		} catch {
			status('이미지 파일을 읽지 못했습니다.');
		}
		return;
	}
	const pos = document.caretRangeFromPoint?.(event.clientX, event.clientY);
	if (pos && editor.contains(pos.commonAncestorContainer)) savedRange = pos;
	insert(clean(data.getData('text/html')) || escapeText(data.getData('text/plain')));
});
function button(label, fn) {
	const el = document.createElement('button');
	el.type = 'button';
	el.textContent = label;
	el.onclick = fn;
	return el;
}
function run(label) {
	actions.get(label)?.();
}
function add(label, fn) {
	actions.set(label, fn);
}
function form(title, inputs, apply, setup) {
	fields.replaceChildren();
	panel.className = '';
	panel.querySelector('h2').textContent = title;
	$('accept').hidden = false;
	const controls = {};
	for (const [key, label, value = '', type = 'text'] of inputs) {
		const wrap = document.createElement('label');
		wrap.textContent = label;
		const el = document.createElement(type === 'textarea' ? 'textarea' : 'input');
		if (type !== 'textarea') el.type = type;
		el.value = value;
		wrap.append(el);
		fields.append(wrap);
		controls[key] = el;
	}
	const values = () => Object.fromEntries(Object.entries(controls).map(([k, el]) => [k, el.value]));
	setup?.(controls);
	panel.returnValue = '';
	panel.onclose = () => {
		if (panel.returnValue === 'ok') apply(values());
	};
	panel.showModal();
	(Object.values(controls)[0] || panel.querySelector('#fields button') || dialog - close).focus();
}
$('dialog-close').onclick = () => panel.close('cancel');
function confirmDocument(title, text, apply) {
	form(title, [], apply, () => {
		const message = document.createElement('p');
		message.textContent = text;
		fields.append(message);
	});
}
function inspect(title, content) {
	form(
		title,
		[],
		() => {},
		() => {
			fields.append(content);
			$('accept').hidden = true;
		},
	);
}
function selectionNode() {
	const node = savedRange?.startContainer;
	return node?.nodeType === 1 ? node : node?.parentElement;
}
function selectNode(el) {
	savedRange = document.createRange();
	savedRange.selectNode(el);
}
function blockNode() {
	const el = selectionNode()?.closest('p,div,h1,h2,h3,h4,li,blockquote,pre,td,th');
	return el && el !== editor && editor.contains(el) ? el : null;
}
function updateBlock(key, value) {
	if (targetRect && cellStart?.isConnected) {
		changeStyle((model, chosen) => {
			for (const { el } of chosen) {
				for (const block of [el, ...el.querySelectorAll('p,div,h1,h2,h3,h4,li,blockquote,pre')]) {
					if (key === 'dir') block.dir = value;
					else block.style[key] = value;
				}
			}
		});
		return;
	}
	restore();
	let el = blockNode();
	if (!el) {
		command('formatBlock', 'p');
		el = blockNode();
	}
	if (el) {
		const clone = el.cloneNode(true);
		if (key === 'dir') clone.dir = value;
		else clone.style[key] = value;
		selectNode(el);
		insert(clone.outerHTML);
	}
}
for (const [label, name, value] of [
	['실행 취소', 'undo'],
	['다시 실행', 'redo'],
	['굵게', 'bold'],
	['기울임', 'italic'],
	['밑줄', 'underline'],
	['취소선', 'strikeThrough'],
	['아래 첨자', 'subscript'],
	['위 첨자', 'superscript'],
	['서식 지우기', 'removeFormat'],
	['왼쪽 정렬', 'justifyLeft'],
	['가운데 정렬', 'justifyCenter'],
	['오른쪽 정렬', 'justifyRight'],
	['양쪽 정렬', 'justifyFull'],
	['번호 목록', 'insertOrderedList'],
	['글머리 목록', 'insertUnorderedList'],
	['들여쓰기', 'indent'],
	['내어쓰기', 'outdent'],
	['인용문', 'formatBlock', 'blockquote'],
	['본문', 'formatBlock', 'p'],
	['제목 1', 'formatBlock', 'h1'],
	['제목 2', 'formatBlock', 'h2'],
	['제목 3', 'formatBlock', 'h3'],
	['구분선', 'insertHorizontalRule'],
	['링크 해제', 'unlink'],
])
	add(label, () => command(name, value));
add('전체 선택', () => {
	restore();
	savedRange.selectNodeContents(editor);
	restore();
});
for (const [label, cmd, initial] of [
	['글자색', 'foreColor', '#173858'],
	['강조색', 'hiliteColor', '#fff3a6'],
])
	add(label, () => form(label, [['color', '색상', initial, 'color']], (v) => command(cmd, v.color)));
add('왼쪽에서 오른쪽', () => updateBlock('dir', 'ltr'));
add('오른쪽에서 왼쪽', () => updateBlock('dir', 'rtl'));
add('링크', () => {
	const selected = savedRange?.toString() || '';
	form(
		'링크 삽입',
		[
			['url', '웹 주소 또는 #doc-위치이름', 'https://'],
			['label', '표시할 글자', selected],
		],
		(v) => {
			const url = validUrl(v.url.trim());
			if (!url) return status('올바른 주소를 입력하세요.');
			insert('<a href="' + escapeText(url) + '">' + escapeText(v.label || url) + '</a>');
		},
	);
});
add('문서 위치', () =>
	form('문서 위치 지정', [['name', '위치 이름']], (v) => {
		if (!/^[\w가-힣-]+$/.test(v.name))
			return status('위치 이름에는 글자, 숫자, 밑줄, 하이픈을 사용할 수 있습니다.');
		insert('<span id="doc-' + escapeText(v.name) + '">' + escapeText(savedRange?.toString() || v.name) + '</span>');
	}),
);
function pictureMarkup(src, alt) {
	return (
		'<img data-size="small" style="width:75%;height:auto" src="' +
		escapeText(src) +
		'" alt="' +
		escapeText(alt) +
		'">'
	);
}
async function image(file) {
	if (!file || !imageTypes.includes(file.type)) return status('PNG, JPEG, WebP, GIF 이미지를 선택하세요.');
	const range = savedRange?.cloneRange();
	try {
		const markup = await readImage(file);
		if (range && editor.contains(range.commonAncestorContainer)) savedRange = range;
		insert(markup);
	} catch {
		status('이미지 파일을 읽지 못했습니다.');
	}
}
add('그림 파일', () => $('imagefile').click());
$('imagefile').onchange = (e) => {
	image(e.target.files[0]);
	e.target.value = '';
};
for (const [label, tag] of [
	['그림 주소', 'img'],
	['동영상', 'video'],
	['오디오', 'audio'],
])
	add(label, () =>
		form(
			label,
			[
				['url', '파일 주소', 'https://'],
				['alt', '설명'],
			],
			(v) => {
				const u = validUrl(v.url.trim(), true);
				if (!u) return status('올바른 파일 주소를 입력하세요.');
				insert(
					tag === 'img'
						? pictureMarkup(u, v.alt)
						: '<' + tag + ' controls src="' + escapeText(u) + '"></' + tag + '>',
				);
			},
		),
	);
add('코드 블록', () =>
	form('코드 블록', [['code', '코드', savedRange?.toString() || '', 'textarea']], (v) =>
		insert('<pre><code>' + escapeText(v.code) + '</code></pre><p><br></p>'),
	),
);
add('접기 영역', () =>
	form(
		'접기 영역',
		[
			['title', '제목', '세부 내용'],
			['body', '내용', '', 'textarea'],
		],
		(v) =>
			insert(
				'<details open><summary>' +
					escapeText(v.title) +
					'</summary><p>' +
					escapeText(v.body).replace(/\n/g, '<br>') +
					'</p></details><p><br></p>',
			),
	),
);
add('접기 해제', () => {
	const el = selectionNode()?.closest('details');
	if (!el) return status('접기 영역 안을 선택하세요.');
	const html =
		'<p>' +
		escapeText(el.querySelector('summary')?.textContent || '') +
		'</p>' +
		Array.from(el.children)
			.filter((child) => child.tagName !== 'SUMMARY')
			.map((child) => child.outerHTML)
			.join('');
	selectNode(el);
	insert(html);
});
add('페이지 나누기', () => insert('<hr class="pagebreak"><p><br></p>'));
add('줄바꿈 없는 공백', () => insert('&nbsp;'));
add('날짜', () => command('insertText', new Date().toLocaleDateString('ko-KR')));
add('시각', () =>
	command('insertText', new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })),
);
for (const [label, options] of [['특수문자', '※ ㎡ ㎥ ㎜ ㎏ ₁ ± × ÷ ① ② ③ ④ ⑤ ⑥ ○ ● □ ■ △ ▲ ✓ → ← ℃ ㎞ ₩ € ©']])
	add(label, () => {
		const group = document.createElement('div');
		for (const c of options.split(' '))
			group.append(
				button(c, () => {
					panel.close();
					command('insertText', c);
				}),
			);
		inspect(label, group);
	});
add('이모지', () => {
	const groups = [
		['진행·결재', '✅완료 ⏳대기 🔄진행 🔍검토 ☑️확인 ❌반려 ⛔중지 🚩중요'],
		['일정·회의', '📅일정 🗓️계획 ⏰마감 🔔알림 📍장소 🤝협의 📢공지 💬의견'],
		['문서·자료', '📄문서 📋체크리스트 📝작성 📎첨부 📁폴더 📊통계 📈증가 📉감소'],
		['현장·안전', '🏗️건설현장 👷작업자 🦺안전조끼 ⛑️안전모 ⚠️주의 🚧공사중 🧯소화기 🛠️보수'],
		['자재·비용', '📦자재 🚚운송 🧾영수증 💳결제 💰예산 🧮정산 📐설계 📏치수'],
		['소통·연락', '👍동의 👏칭찬 🙏감사 💡제안 📞전화 ✉️메일 📣안내 🎯목표'],
	];
	const list = document.createElement('div');
	list.className = 'emoji-picker';
	for (const [title, entries] of groups) {
		const section = document.createElement('section'),
			heading = document.createElement('h3');
		heading.textContent = title;
		section.append(heading);
		for (const entry of entries.split(' ')) {
			const split = entry.search(/[가-힣]/u),
				symbol = entry.slice(0, split),
				name = entry.slice(split);
			const control = button(symbol, () => {
				panel.close();
				command('insertText', symbol);
			});
			control.title = name;
			control.setAttribute('aria-label', name);
			section.append(control);
		}
		list.append(section);
	}
	inspect('이모지', list);
});
function replaceBody(html) {
	restore();
	savedRange.selectNodeContents(editor);
	insert(html || '<p><br></p>');
}
add('HTML 원본', () =>
	form('HTML 원본 편집', [['html', '문서 HTML', clean(editor.innerHTML), 'textarea']], (v) =>
		replaceBody(clean(v.html)),
	),
);
add('새 문서', () => {
	confirmDocument('새 문서', '현재 본문을 비우고 새 문서를 시작할까요?', () => replaceBody('<p><br></p>'));
});
add('열기', () => $('openfile').click());
$('openfile').onchange = async (e) => {
	const file = e.target.files[0];
	if (!file) return;
	const raw = await file.text();
	replaceBody(/\.txt$/i.test(file.name) ? escapeText(raw).replace(/\n/g, '<br>') : clean(raw));
	e.target.value = '';
};
add('임시저장', () => {
	dirty = true;
	persist();
});
add('임시저장 복구', () => {
	try {
		const draft = localStorage.getItem(draftKey);
		if (draft) confirmDocument('임시저장 복구', '임시저장한 본문을 불러올까요?', () => replaceBody(clean(draft)));
		else if (!draft) status('임시저장된 문서가 없습니다.');
	} catch {
		status('임시저장을 읽을 수 없습니다.');
	}
});
add('문서 저장', () => {
	const css =
		'body{font:16px/1.6 sans-serif;max-width:800px;margin:auto}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:6px;vertical-align:middle}img,video{max-width:100%}img[data-size=full]{display:block;width:100%!important;margin-inline:0!important}.pagebreak{break-after:page}';
	const html =
		'<!doctype html><html lang="ko"><meta charset="utf-8"><title>품의 문서</title><style>' +
		css +
		'</style><body>' +
		clean(editor.innerHTML) +
		'</body></html>';
	const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
	const a = document.createElement('a');
	a.href = url;
	a.download = '품의문서.html';
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 2000);
	persist();
	status('문서 파일을 저장했습니다.');
});
$('download').onclick = () => run('문서 저장');
add('미리보기', () => {
	const doc = document.createElement('div');
	doc.className = 'document';
	doc.innerHTML = clean(editor.innerHTML);
	inspect('인쇄 전 미리보기', doc);
	panel.classList.add('preview');
	document.getElementById('dialog-close').focus();
});
add('인쇄', () => window.print());
add('전체 화면', async () => {
	try {
		if (document.fullscreenElement) await document.exitFullscreen();
		else await document.documentElement.requestFullscreen();
	} catch {
		document.body.classList.toggle('expanded');
	}
});
add('문단 경계', () => editor.classList.toggle('blocks'));
add('숨은 문자 보기', () => {
	const pre = document.createElement('pre');
	pre.style.whiteSpace = 'pre-wrap';
	pre.textContent = editor.innerText
		.replace(/ /g, '·')
		.replace(/\u00a0/g, '⍽')
		.replace(/\t/g, '→')
		.replace(/\n/g, '↵\n');
	inspect('공백 및 줄바꿈', pre);
});
add('도움말', () => {
	const p = document.createElement('p');
	p.textContent =
		'Ctrl+B 굵게 · Ctrl+Z 실행 취소 · Ctrl+S 파일 저장. 표에서 ↑·↓는 같은 열의 위·아래 칸으로 이동합니다. Tab은 다음 칸, Shift+Tab은 이전 칸으로 이동합니다. 셀 합치기는 시작 셀에서 마지막 셀을 Shift+클릭하거나 표 도구에서 병합 범위를 선택하세요. 임시저장은 이 브라우저에만 보관됩니다.';
	inspect('편집기 도움말', p);
});

// 병합된 셀을 포함해 화면상의 행과 열 좌표를 계산한다.
function layout(table) {
	const rows = Array.from(table.rows),
		grid = rows.map(() => []),
		cells = [];
	rows.forEach((row, y) => {
		let x = 0;
		for (const el of row.cells) {
			while (grid[y][x]) x++;
			const w = el.colSpan,
				h = Math.min(el.rowSpan || rows.length - y, rows.length - y);
			const entry = { el, x, y, w, h };
			cells.push(entry);
			for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) grid[yy][xx] = entry;
			x += w;
		}
	});
	return { grid, cells, height: rows.length, width: Math.max(0, ...grid.map((row) => row.length)) };
}
function locateCell() {
	const el = selectionNode()?.closest('td,th');
	return el && el !== editor && editor.contains(el) ? el : null;
}
function clearMarked() {
	editor.querySelectorAll('.selected').forEach((el) => el.classList.remove('selected'));
	targetRect = null;
}
function mark(first, last) {
	clearMarked();
	const tbl = first?.closest('table');
	if (!tbl || tbl !== last?.closest('table')) return;
	const { cells } = layout(tbl),
		a = cells.find((c) => c.el === first),
		b = cells.find((c) => c.el === last);
	const r = {
		x: Math.min(a.x, b.x),
		y: Math.min(a.y, b.y),
		endX: Math.max(a.x + a.w, b.x + b.w),
		endY: Math.max(a.y + a.h, b.y + b.h),
	};
	let intersect;
	let previousCount = -1;
	do {
		intersect = cells.filter((c) => c.x < r.endX && c.x + c.w > r.x && c.y < r.endY && c.y + c.h > r.y);
		if (intersect.length === previousCount) break;
		previousCount = intersect.length;
		for (const c of intersect) {
			r.x = Math.min(r.x, c.x);
			r.y = Math.min(r.y, c.y);
			r.endX = Math.max(r.endX, c.x + c.w);
			r.endY = Math.max(r.endY, c.y + c.h);
		}
	} while (true);
	intersect.forEach((c) => c.el.classList.add('selected'));
	targetRect = r;
}
let cellGesture = null;
let keepDragSelection = false;
editor.addEventListener('pointerdown', (event) => {
	keepDragSelection = false;
	const first = event.target.closest('td,th');
	if (!first || event.button !== 0 || event.pointerType === 'touch' || rangeMode || event.shiftKey) return;
	cellGesture = { id: event.pointerId, first, last: first, dragging: false };
});
function trackCell(event) {
	const gesture = cellGesture;
	if (!gesture || event.pointerId !== gesture.id) return;
	const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest('td,th');
	if (!cell || cell.closest('table') !== gesture.first.closest('table') || cell === gesture.last) return;
	gesture.last = cell;
	gesture.dragging = true;
	editor.classList.add('cell-selecting');
	mark(gesture.first, cell);
	getSelection().removeAllRanges();
}
document.addEventListener('pointermove', trackCell);
document.addEventListener('pointerup', (event) => {
	const gesture = cellGesture;
	if (!gesture || event.pointerId !== gesture.id) return;
	trackCell(event);
	cellGesture = null;
	editor.classList.remove('cell-selecting');
	if (!gesture.dragging) return;
	cellStart = gesture.first;
	savedRange = document.createRange();
	savedRange.selectNodeContents(cellStart);
	savedRange.collapse(true);
	restore();
	keepDragSelection = true;
	quick();
});
function cancelCellGesture() {
	if (cellGesture?.dragging) clearMarked();
	cellGesture = null;
	editor.classList.remove('cell-selecting');
}
document.addEventListener('pointercancel', cancelCellGesture);
window.addEventListener('blur', cancelCellGesture);
editor.addEventListener('dragstart', (event) => {
	if (cellGesture && !event.target.closest('img,a')) event.preventDefault();
});
let rangeMode = false;
editor.addEventListener('click', (e) => {
	if (keepDragSelection) {
		keepDragSelection = false;
		return;
	}
	const el = e.target.closest('td,th');
	if (el && (e.shiftKey || rangeMode) && cellStart) {
		mark(cellStart, el);
		rangeMode = false;
	} else {
		clearMarked();
		cellStart = el;
	}
	remember();
	quick();
});
function tableInsert(rows, cols, headers) {
	if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows > 50 || cols > 20)
		return status('표 크기는 1~50행, 1~20열로 입력하세요.');
	let html = '<table><tbody>';
	for (let r = 0; r < rows; r++) {
		html += '<tr>';
		for (let c = 0; c < cols; c++) {
			const tag = headers && r === 0 ? 'th' : 'td';
			html += '<' + tag + '>' + (headers && r === 0 ? escapeText(headers[c]) : '<br>') + '</' + tag + '>';
		}
		html += '</tr>';
	}
	insert(html + '</tbody></table><p><br></p>');
}
add('표 삽입', () =>
	form(
		'표 삽입',
		[
			['rows', '행', '3', 'number'],
			['cols', '열', '4', 'number'],
		],
		(v) => tableInsert(Number(v.rows), Number(v.cols)),
		(controls) => {
			for (const [el, max] of [
				[controls.rows, 50],
				[controls.cols, 20],
			]) {
				el.required = true;
				el.min = 1;
				el.max = max;
			}
			const grid = document.createElement('div');
			grid.className = 'grid';
			fields.prepend(grid);
			let pointerId = null;
			function gridCell(event) {
				const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest('button');
				return cell?.parentElement === grid ? cell : null;
			}
			let hoveredCell;
			function previewCell(cell) {
				if (hoveredCell !== cell) {
					hoveredCell?.classList.remove('grid-tip');
					cell.classList.add('grid-tip');
					hoveredCell = cell;
				}
				const index = Array.prototype.indexOf.call(grid.children, cell);
				controls.rows.value = Math.floor(index / 8) + 1;
				controls.cols.value = (index % 8) + 1;
				Array.from(grid.children).forEach((item, i) =>
					item.classList.toggle(
						'on',
						i % 8 < Number(controls.cols.value) && Math.floor(i / 8) < Number(controls.rows.value),
					),
				);
			}
			grid.onpointerdown = (event) => {
				if (event.button !== 0 || !gridCell(event)) return;
				pointerId = event.pointerId;
				grid.setPointerCapture(pointerId);
				previewCell(gridCell(event));
			};
			grid.onpointermove = (event) => {
				const cell = gridCell(event);
				if (cell && (pointerId === null || pointerId === event.pointerId)) previewCell(cell);
			};
			grid.onpointerup = (event) => {
				if (event.pointerId !== pointerId) return;
				pointerId = null;
				const cell = gridCell(event);
				if (cell) {
					previewCell(cell);
					panel.close('ok');
				}
			};
			grid.onlostpointercapture = () => {
				pointerId = null;
			};
			for (let y = 1; y <= 6; y++)
				for (let x = 1; x <= 8; x++) {
					const b = button('', () => {
						controls.rows.value = y;
						controls.cols.value = x;
						panel.close('ok');
					});
					b.setAttribute('aria-label', y + '행 ' + x + '열');
					b.title = y + '행 ' + x + '열';
					grid.append(b);
				}
		},
	),
);
add('구매 내역표', () => tableInsert(4, 4, ['품목', '수량', '단가', '금액']));
add('병합 범위 선택', () => {
	cellStart = locateCell();
	if (!cellStart) return status('시작 셀을 먼저 선택하세요.');
	rangeMode = true;
	status('합칠 범위의 마지막 셀을 누르세요.');
});
function editTable(op, boundary) {
	const cell = locateCell() || cellStart;
	if (!cell || !editor.contains(cell)) return status('표 안의 셀을 먼저 선택하세요.');
	const original = cell.closest('table'),
		table = original.cloneNode(true),
		{ cells, width, height } = layout(table);
	const current = cells.find(
		(c) => c.el.parentElement.rowIndex === cell.parentElement.rowIndex && c.el.cellIndex === cell.cellIndex,
	);
	if (!current) return;
	let { x, y } = current;
	const fresh = (xx, yy) => {
		const el = document.createElement('td');
		el.append(document.createElement('br'));
		return { el, x: xx, y: yy, h: 1, w: 1 };
	};
	let entries = cells.slice(),
		H = height,
		W = width;
	const rowHeights = Array.from(table.rows, row => row.style.height);
	if (op === '표 삭제') entries = [];
	else if (op === '셀 합치기') {
		const r = targetRect;
		if (!r) return status('먼저 병합 범위를 선택하세요.');
		const inside = entries.filter((c) => c.x >= r.x && c.x < r.endX && c.y >= r.y && c.y < r.endY);
		if (inside.length < 2) return status('두 개 이상의 셀을 선택하세요.');
		const keep = inside[0];
		for (const other of inside.slice(1)) {
			if (other.el.textContent.trim() || other.el.querySelector('img,video,audio')) {
				keep.el.append(document.createElement('br'), ...other.el.childNodes);
			}
		}
		keep.w = r.endX - r.x;
		keep.h = r.endY - r.y;
		entries = entries.filter((c) => c === keep || !inside.includes(c));
		x = r.x;
		y = r.y;
	} else if (op === '행 분할' || op === '열 분할') {
		const vertical = op === '행 분할';
		const axis = vertical ? 'y' : 'x',
			span = vertical ? 'h' : 'w';
		if (current[span] === 1) {
			for (const entry of entries) {
				if (entry === current) continue;
				if (entry[axis] > current[axis]) entry[axis]++;
				else if (entry[axis] + entry[span] > current[axis]) entry[span]++;
			}
			current[span]++;
			if (vertical) {
				H++;
				rowHeights.splice(y + 1, 0, '');
			}
			else W++;
		}
		const second = fresh(x, y);
		second.w = current.w;
		second.h = current.h;
		current[span] = Math.ceil(current[span] / 2);
		second[axis] += current[span];
		second[span] -= current[span];
		entries.push(second);
	} else if (op === '너비 맞춤') {
		for (const entry of entries) {
			entry.el.removeAttribute('width');
			entry.el.style.removeProperty('width');
		}
		table.style.width = '100%';
		table.style.tableLayout = 'fixed';
	} else if (op === '셀 나누기') {
		for (let i = 0; i < current.h; i++)
			for (let j = 0; j < current.w; j++) if (i || j) entries.push(fresh(x + j, y + i));
		current.w = 1;
		current.h = 1;
	} else {
		const row = op.startsWith('행'),
			axis = row ? 'y' : 'x',
			span = row ? 'h' : 'w',
			del = op.endsWith('삭제'),
			at = boundary ?? current[axis] + (op.endsWith('뒤 추가') ? current[span] : 0);
		for (const c of entries) {
			if (del) {
				if (c[axis] > at) c[axis]--;
				else if (c[axis] + c[span] > at) c[span]--;
			} else if (c[axis] >= at) c[axis]++;
			else if (c[axis] + c[span] > at) c[span]++;
		}
		entries = entries.filter((c) => c.w && c.h);
		if (row) {
			H += del ? -1 : 1;
			if (del) rowHeights.splice(at, 1);
			else rowHeights.splice(at, 0, '');
		}
		else W += del ? -1 : 1;
		if (!del)
			for (let q = 0; q < (row ? W : H); q++) {
				const xx = row ? q : at,
					yy = row ? at : q;
				if (!entries.some((c) => xx >= c.x && xx < c.x + c.w && yy >= c.y && yy < c.y + c.h))
					entries.push(fresh(xx, yy));
			}
	}
	const anchor = document.createRange();
	anchor.selectNode(original);
	savedRange = anchor;
	if (!entries.length) {
		insert('<p><br></p>');
		clearMarked();
		cellStart = null;
		return;
	}
	const tbody = document.createElement('tbody');
	for (let i = 0; i < H; i++) {
		const tr = tbody.insertRow();
		tr.style.height = rowHeights[i];
		for (const c of entries.filter((c) => c.y === i).sort((a, b) => a.x - b.x)) {
			c.el.colSpan = c.w;
			c.el.rowSpan = c.h;
			c.el.classList.remove('selected');
			tr.append(c.el);
		}
	}
	const caption = table.caption?.cloneNode(true);
	const columns = W === width && op !== '너비 맞춤' ? table.querySelector(':scope > colgroup') : null;
	table.replaceChildren(tbody);
	if (columns) table.prepend(columns);
	if (caption) table.prepend(caption);
	const tables = Array.from(editor.querySelectorAll('table')),
		index = tables.indexOf(original);
	insert(table.outerHTML);
	clearMarked();
	const next = editor.querySelectorAll('table')[index];
	cellStart = next && layout(next).grid[Math.min(y, H - 1)]?.[Math.min(x, W - 1)]?.el;
	if (cellStart) {
		savedRange = document.createRange();
		savedRange.selectNodeContents(cellStart);
		savedRange.collapse(true);
		restore();
	}
}
for (const op of [
	'행 분할',
	'열 분할',
	'너비 맞춤',
	'행 앞 추가',
	'행 뒤 추가',
	'행 삭제',
	'열 앞 추가',
	'열 뒤 추가',
	'열 삭제',
	'셀 합치기',
	'셀 나누기',
	'표 삭제',
])
	add(op, () => editTable(op));
let verticalDestination = null;
let verticalColumn = 0;
editor.addEventListener('pointerdown', () => {
	verticalDestination = null;
});
editor.addEventListener('keydown', (e) => {
	const vertical = e.key === 'ArrowDown' || e.key === 'ArrowUp';
	if (!vertical) verticalDestination = null;
	if (composing || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
	if (e.key !== 'Tab' && !(vertical && !e.shiftKey && getSelection().isCollapsed)) return;
	remember();
	const cell = locateCell();
	if (!cell) return;
	const { cells, grid } = layout(cell.closest('table'));
	const index = cells.findIndex((entry) => entry.el === cell);
	if (index < 0) return;
	let next;
	if (vertical) {
		const current = cells[index];
		// 가로로 병합된 셀을 통과해도 출발한 열을 유지한다.
		if (verticalDestination !== cell) verticalColumn = current.x;
		const row = e.key === 'ArrowDown' ? current.y + current.h : current.y - 1;
		next = grid[row]?.[verticalColumn];
		e.preventDefault();
	} else {
		next = cells[index + (e.shiftKey ? -1 : 1)];
		if (next) e.preventDefault();
	}
	if (!next) return;
	verticalDestination = vertical ? next.el : null;
	clearMarked();
	focusCell(next.el);
	next.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
});
function matches(query) {
	const ranges = [];
	if (!query) return ranges;
	const walk = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
	for (let node; (node = walk.nextNode()); ) {
		let pos = 0;
		while ((pos = node.data.indexOf(query, pos)) !== -1) {
			const r = document.createRange();
			r.setStart(node, pos);
			pos += query.length;
			r.setEnd(node, pos);
			ranges.push(r);
		}
	}
	return ranges;
}
add('찾기·바꾸기', () =>
	form(
		'찾기·바꾸기',
		[
			['find', '찾을 글자', savedRange?.toString() || ''],
			['replacement', '바꿀 글자'],
		],
		() => {},
		(ctrl) => {
			$('accept').hidden = true;
			let index = 0;
			const note = document.createElement('p');
			note.setAttribute('role', 'status');
			fields.append(
				button('다음 찾기', () => {
					const hits = matches(ctrl.find.value);
					if (!hits.length) {
						note.textContent = '찾은 결과가 없습니다.';
						return;
					}
					index %= hits.length;
					const r = hits[index++];
					savedRange = r;
					r.startContainer.parentElement.scrollIntoView({ block: 'nearest' });
					getSelection().removeAllRanges();
					getSelection().addRange(r);
					note.textContent = index + ' / ' + hits.length + '번째 결과';
				}),
				button('모두 바꾸기', () => {
					const hits = matches(ctrl.find.value);
					if (!hits.length) {
						note.textContent = '찾은 결과가 없습니다.';
						return;
					}
					panel.close();
					for (const r of hits.reverse()) {
						savedRange = r;
						command('insertText', ctrl.replacement.value);
					}
					status(hits.length + '곳을 바꿨습니다.');
				}),
				note,
			);
		},
	),
);
add('글자 수', () => {
	const p = document.createElement('p');
	p.textContent = $('count').textContent;
	inspect('문서 통계', p);
});
const iconPaths = {
	photo: 'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.01',
	video: 'M3 6h12v12H3z M15 10l6-4v12l-6-4',
	smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M8 9h.01 M16 9h.01 M7.5 14q4.5 6 9 0',
	quote: 'M4 14q0-6 6-8 M4 13h6v6H4z M14 14q0-6 6-8 M14 13h6v6h-6z',
	line: 'M3 12h18',
	link: 'M10 14l4-4 M8 15l-1 1a3 3 0 0 1-4-4l4-4a4 4 0 0 1 6 0 M16 9l1-1a3 3 0 0 1 4 4l-4 4a4 4 0 0 1-6 0',
	calendar: 'M3 5h18v16H3z M3 10h18 M7 3v5 M17 3v5 M7 14h2 M12 14h2',
	code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16',
	table: 'M3 4h18v16H3z M3 10h18 M3 15h18 M9 4v16 M15 4v16',
	preview: 'M2 12q10-15 20 0-10 15-20 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
	more: 'M5 12h.1 M12 12h.1 M19 12h.1',
	undo: 'M8 5L3 10l5 5 M4 10h10a6 6 0 0 1 6 6',
	redo: 'M16 5l5 5-5 5 M20 10H10a6 6 0 0 0-6 6',
	bold: 'M6 4h7a4 4 0 0 1 0 8H6z M6 12h8a4 4 0 0 1 0 8H6z',
	italic: 'M11 4h8 M5 20h8 M15 4L9 20',
	underline: 'M6 4v7a6 6 0 0 0 12 0V4 M4 21h16',
	strike: 'M17 6q-2-3-6-2-7 1-4 6 M17 14q3 5-3 6-5 1-8-2 M3 12h18',
	color: 'M6 17l6-13 6 13 M9 13h6 M4 21h16',
	highlight: 'M4 20h8 M7 15l9-11 4 4-9 11z',
	left: 'M3 5h18 M3 10h11 M3 15h18 M3 20h11',
	center: 'M3 5h18 M7 10h10 M3 15h18 M7 20h10',
	right: 'M3 5h18 M10 10h11 M3 15h18 M10 20h11',
	list: 'M4 6h.1 M4 12h.1 M4 18h.1 M9 6h12 M9 12h12 M9 18h12',
	number: 'M3 4h1v5 M2 13q5-2 2 2l-2 3h4 M9 6h12 M9 16h12',
};
function iconTool(action, icon, caption, handler) {
	const el = button('', handler || (() => run(action)));
	el.className = caption ? 'insert-tool' : 'format-tool';
	el.title = action;
	el.setAttribute('aria-label', action);
	const ns = 'http://www.w3.org/2000/svg';
	const svg = document.createElementNS(ns, 'svg');
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('aria-hidden', 'true');
	const path = document.createElementNS(ns, 'path');
	path.setAttribute('d', iconPaths[icon]);
	svg.append(path);
	el.append(svg);
	if (caption) el.append(document.createTextNode(caption));
	return el;
}
function showAllTools() {
	const content = document.createElement('div');
	const search = document.createElement('input');
	search.type = 'search';
	search.placeholder = '기능 이름 검색';
	search.setAttribute('aria-label', search.placeholder);
	const list = document.createElement('div');
	list.className = 'command-list';
	content.append(search, list);
	function filter() {
		list.replaceChildren();
		for (const label of actions.keys()) {
			if (!draftKey && ['임시저장', '임시저장 복구'].includes(label)) continue;
			if (!label.includes(search.value.trim())) continue;
			list.append(
				button(label, () => {
					panel.addEventListener('close', () => run(label), { once: true });
					panel.close();
				}),
			);
		}
		if (!list.childElementCount) list.textContent = '검색된 기능이 없습니다.';
	}
	filter();
	search.oninput = filter;
	inspect('전체 도구', content);
	search.focus();
}
for (const [action, icon, caption] of [
	['그림 파일', 'photo', '사진'],

	['이모지', 'smile', '이모지'],
	['인용문', 'quote', '인용구'],
	['구분선', 'line', '구분선'],
	['링크', 'link', '링크'],

	['코드 블록', 'code', '코드'],
	['표 삽입', 'table', '표'],
	['미리보기', 'preview', '미리보기'],
])
	$('insert-tools').append(iconTool(action, icon, caption));
$('insert-tools').append(iconTool('전체 도구', 'more', '더보기', showAllTools));
function selector(label, values, fn) {
	const select = document.createElement('select');
	select.setAttribute('aria-label', label);
	select.add(new Option(label, ''));
	for (const [text, value] of values) select.add(new Option(text, value));
	select.onchange = () => {
		fn(select.value);
		select.selectedIndex = 0;
	};
	$('tools').append(select);
}
selector(
	'문단',
	[
		['본문', 'p'],
		['큰 제목', 'h1'],
		['중간 제목', 'h2'],
		['작은 제목', 'h3'],
	],
	(v) => command('formatBlock', v),
);
selector(
	'글꼴',
	['맑은 고딕', '굴림', '바탕', 'Arial', 'Georgia', 'monospace'].map((v) => [v, v]),
	(v) => command('fontName', v),
);
selector(
	'글자 크기',
	['작게', '기본', '중간', '크게', '아주 크게'].map((v, i) => [v, String(i + 2)]),
	(v) => command('fontSize', v),
);
selector(
	'줄 간격',
	['1', '1.3', '1.6', '2', '2.5'].map((v) => [v + '배', v]),
	(v) => updateBlock('lineHeight', v),
);
for (const group of [
	[
		['굵게', 'bold'],
		['기울임', 'italic'],
		['밑줄', 'underline'],
		['취소선', 'strike'],
		['글자색', 'color'],
		['강조색', 'highlight'],
	],
	[
		['왼쪽 정렬', 'left'],
		['가운데 정렬', 'center'],
		['오른쪽 정렬', 'right'],
		['글머리 목록', 'list'],
		['번호 목록', 'number'],
	],
	[
		['실행 취소', 'undo'],
		['다시 실행', 'redo'],
	],
]) {
	const section = document.createElement('span');
	section.className = 'format-group';
	for (const [action, icon] of group) section.append(iconTool(action, icon));
	$('tools').append(section);
}
const tableIcons = {
	'셀 합치기': 'M3 5h18v14H3z M6 12h12 M9 9v6 M15 9v6',
	'행 분할': 'M3 5h18v14H3z M2 12h20',
	'열 분할': 'M3 5h18v14H3z M12 3v18',
	'너비 맞춤': 'M3 13h18v7H3z M9 13v7 M15 13v7 M3 7h18 M6 4L3 7l3 3 M18 4l3 3-3 3',
	'행 뒤 추가': 'M3 3h18v9H3z M3 7h18 M12 14v8 M8 18h8',
	'열 뒤 추가': 'M3 3h9v18H3z M7 3v18 M14 12h8 M18 8v8',
	'행 삭제': 'M3 3h18v10H3z M3 8h18 M8 18h8',
	'열 삭제': 'M3 3h9v18H3z M7 3v18 M15 12h7',
};
Object.assign(iconPaths, tableIcons);
const tableGroup = document.createElement('span');
tableGroup.className = 'format-group table-group';
tableGroup.setAttribute('role', 'group');
tableGroup.setAttribute('aria-label', '표 전용 도구');
tableGroup.hidden = true;
for (const action of Object.keys(tableIcons)) tableGroup.append(iconTool(action, action));
$('tools').append(tableGroup);

const stylesPopup = document.createElement('div');
stylesPopup.className = 'table-style-panel';
stylesPopup.hidden = true;
document.body.append(stylesPopup);
let styleButton;
function hideStyles() {
	stylesPopup.hidden = true;
	styleButton?.setAttribute('aria-expanded', 'false');
	styleButton = null;
}
function changeStyle(apply) {
	const active = locateCell() || cellStart,
		original = active?.closest('table');
	if (!original || !editor.contains(original)) return hideStyles();
	const index = Array.from(editor.querySelectorAll('table')).indexOf(original);
	const pos = layout(original).cells.find((c) => c.el === active),
		range = targetRect;
	const copy = original.cloneNode(true),
		model = layout(copy);
	const chosen = model.cells.filter((c) =>
		range
			? c.x >= range.x && c.x < range.endX && c.y >= range.y && c.y < range.endY
			: c.x === pos.x && c.y === pos.y,
	);
	apply(model, chosen, copy);
	copy.querySelectorAll('.selected').forEach((el) => el.classList.remove('selected'));
	hideStyles();
	selectNode(original);
	insert(copy.outerHTML);
	clearMarked();
	const next = layout(editor.querySelectorAll('table')[index]).grid;
	focusCell(next[pos.y][pos.x].el);
	if (range) mark(next[range.y][range.x].el, next[range.endY - 1][range.endX - 1].el);
	scheduleOverlay();
}
const cellAlignment = { justifyLeft: 'left', justifyCenter: 'center', justifyRight: 'right', justifyFull: 'justify' };
const cellTextCommands = new Set([
	'bold', 'italic', 'underline', 'strikeThrough', 'superscript', 'subscript', 'fontName', 'fontSize',
	'foreColor', 'hiliteColor', 'removeFormat', 'formatBlock', 'indent', 'outdent', 'insertOrderedList', 'insertUnorderedList',
]);
function formatSelectedCells(name, value) {
	if (cellAlignment[name]) {
		changeStyle((model, chosen) => {
			for (const { el } of chosen)
				for (const block of [el, ...el.querySelectorAll('p,div,h1,h2,h3,h4,li,blockquote,pre')])
					block.style.textAlign = cellAlignment[name];
		});
		return true;
	}
	if (!cellTextCommands.has(name)) return false;
	// 별도 문서에서 셀 내용을 편집하고 원본에는 하나의 실행 취소 단위로 반영한다.
	const frame = document.createElement('iframe');
	frame.className = 'cell-format-workspace';
	frame.tabIndex = -1;
	frame.setAttribute('aria-hidden', 'true');
	document.body.append(frame);
	try {
		const doc = frame.contentDocument;
		const toggle = ['bold', 'italic', 'underline', 'strikeThrough', 'superscript', 'subscript', 'insertOrderedList', 'insertUnorderedList'].includes(name);
		changeStyle((model, chosen) => {
			const originals = layout(cellStart.closest('table')).grid;
			const items = chosen.map(({ el, x, y }) => {
				const source = originals[y][x].el;
				const holder = doc.createElement('div');
				holder.contentEditable = 'true';
				const style = getComputedStyle(source);
				holder.style.fontWeight = style.fontWeight;
				holder.style.fontStyle = style.fontStyle;
				holder.innerHTML = el.innerHTML;
				const empty = !holder.textContent && !holder.querySelector('img,video,audio,table,hr');
				if (empty) {
					const br = holder.querySelector('br');
					if (br) br.replaceWith('\u200b');
					else holder.append('\u200b');
				}
				doc.body.append(holder);
				const range = doc.createRange();
				range.selectNodeContents(holder);
				const select = () => {
					holder.focus();
					doc.getSelection().removeAllRanges();
					doc.getSelection().addRange(range);
				};
				select();
				return { el, holder, empty, select, active: toggle && doc.queryCommandState(name) };
			});
			const enable = !items.every(item => item.active);
			for (const { el, holder, empty, select, active } of items) {
				if (toggle && enable === active) continue;
				select();
				doc.execCommand(name, false, value);
				el.innerHTML = empty ? holder.innerHTML.replace('\u200b', '<br>') : holder.innerHTML;
			}
		});
	} finally {
		frame.remove();
	}
	return true;
}
const recentColors = [];
function titleLine(label) {
	const el = document.createElement('strong');
	el.textContent = label;
	stylesPopup.append(el);
}
function colorField(label, value) {
	const wrap = document.createElement('label'),
		input = document.createElement('input');
	wrap.textContent = label;
	input.type = 'color';
	input.value = value;
	wrap.append(input);
	stylesPopup.append(wrap);
	return input;
}
function setFill(color) {
	if (color) {
		const i = recentColors.indexOf(color);
		if (i >= 0) recentColors.splice(i, 1);
		recentColors.unshift(color);
		recentColors.splice(8);
	}
	changeStyle((model, chosen) => chosen.forEach((c) => (c.el.style.backgroundColor = color)));
}
function swatches(colors) {
	const group = document.createElement('div');
	group.className = 'swatches';
	for (const color of colors) {
		const el = button('', () => setFill(color));
		el.title = color;
		el.setAttribute('aria-label', '셀 배경색 ' + color);
		el.style.backgroundColor = color;
		group.append(el);
	}
	stylesPopup.append(group);
}
function showFill() {
	if (recentColors.length) {
		titleLine('최근 사용한 색');
		swatches(recentColors);
	}
	titleLine('셀 배경색');
	swatches(
		'#ffffff #e2e8f0 #fca5a5 #fdba74 #fde68a #bbf7d0 #bae6fd #bfdbfe #ddd6fe #fbcfe8 #94a3b8 #ef4444 #f97316 #eab308 #22c55e #14b8a6 #0ea5e9 #3b82f6 #8b5cf6 #ec4899 #334155 #991b1b #9a3412 #854d0e #166534 #115e59 #075985 #1e40af #5b21b6 #831843'.split(
			' ',
		),
	);
	const color = colorField('사용자 지정 색', '#93c5fd');
	stylesPopup.append(
		button('색 적용', () => setFill(color.value)),
		button('배경색 지우기', () => setFill('')),
	);
}
function paintBorders(model, line, outer) {
	for (const { el, x, y, w, h } of model.cells) {
		el.style.border = outer ? 'none' : line;
		if (outer) {
			if (!x) el.style.borderLeft = line;
			if (!y) el.style.borderTop = line;
			if (x + w === model.width) el.style.borderRight = line;
			if (y + h === model.height) el.style.borderBottom = line;
		}
	}
}
function showVerticalAlignment() {
	titleLine('셀 세로 정렬');
	const active = locateCell() || cellStart;
	const cells = targetRect ? Array.from(active.closest('table').querySelectorAll('.selected')) : [active];
	for (const [label, value] of [
		['위쪽 정렬', 'top'],
		['가운데 정렬', 'middle'],
		['아래쪽 정렬', 'bottom'],
	]) {
		const option = button(label, () =>
			changeStyle((model, chosen) => {
				for (const { el } of chosen) el.style.verticalAlign = value;
			}),
		);
		option.setAttribute(
			'aria-pressed',
			String(cells.length > 0 && cells.every((el) => getComputedStyle(el).verticalAlign === value)),
		);
		stylesPopup.append(option);
	}
}
function showBorders() {
	titleLine('표 테두리');
	const color = colorField('선 색상', '#64748b');
	const scope = document.createElement('select');
	scope.setAttribute('aria-label', '테두리 적용 범위');
	scope.add(new Option('전체 테두리', 'all'));
	scope.add(new Option('바깥쪽 테두리', 'outer'));
	stylesPopup.append(scope);
	for (const [label, line] of [
		['가는 실선', '1px solid'],
		['굵은 실선', '2px solid'],
		['점선', '1px dotted'],
		['파선', '1px dashed'],
		['이중선', '3px double'],
		['테두리 없음', 'none'],
	]) {
		const el = button(label, () =>
			changeStyle((model) =>
				paintBorders(model, line === 'none' ? line : line + ' ' + color.value, scope.value === 'outer'),
			),
		);
		const sample = document.createElement('i');
		sample.style.borderTop = line + ' currentColor';
		el.append(sample);
		stylesPopup.append(el);
	}
}
function showPresets() {
	titleLine('표 스타일');
	const group = document.createElement('div');
	group.className = 'table-presets';
	stylesPopup.append(group);
	for (const [label, kind] of [
		['기본 격자', 'grid-style'],
		['행 구분선', 'lines'],
		['줄무늬', 'stripe'],
		['점선 격자', 'dots'],
	]) {
		const el = button(label, () =>
			changeStyle((model) => {
				paintBorders(
					model,
					kind === 'dots' ? '1px dotted #94a3b8' : kind === 'lines' ? 'none' : '1px solid #94a3b8',
					false,
				);
				for (const { el, y } of model.cells) {
					el.style.backgroundColor = kind === 'stripe' && y % 2 ? '#edf2f6' : '';
					if (kind === 'lines') el.style.borderBottom = '1px solid #94a3b8';
				}
			}),
		);
		const sample = document.createElement('span');
		sample.className = 'sample-grid ' + kind;
		for (let n = 0; n < 9; n++) sample.append(document.createElement('i'));
		el.prepend(sample);
		group.append(el);
	}
	titleLine('헤더 위치');
	for (const [label, top, side] of [
		['헤더 없음', false, false],
		['첫 행 (가로)', true, false],
		['첫 열 (세로)', false, true],
		['첫 행과 첫 열', true, true],
	]) {
		const option = button(label, () =>
			changeStyle((model) => {
				for (const { el, x, y } of model.cells) {
					const scope = top && !y ? 'col' : side && !x ? 'row' : '',
						next = document.createElement(scope ? 'th' : 'td');
					for (const attr of el.attributes)
						if (attr.name !== 'scope') next.setAttribute(attr.name, attr.value);
					if (scope) next.scope = scope;
					next.append(...el.childNodes);
					el.replaceWith(next);
				}
			}),
		);
		option.className = 'header-option';
		const sample = document.createElement('span');
		sample.className = 'header-sample';
		sample.setAttribute('aria-hidden', 'true');
		for (let row = 0; row < 3; row++) {
			for (let col = 0; col < 3; col++) {
				const cell = document.createElement('span');
				if ((top && row === 0) || (side && col === 0)) cell.className = 'is-header';
				sample.append(cell);
			}
		}
		option.append(sample);
		stylesPopup.append(option);
	}
}
Object.assign(iconPaths, {
	fill: 'M4 12l8-8 8 8-8 8z M7 3l6 6 M21 16q-4 5 0 5 3 0 0-5',
	verticalAlign: 'M3 12h18 M12 2v7l-3-3 M12 9l3-3 M12 22v-7l-3 3 M12 15l3 3',
	borders: 'M3 5h18 M3 12h18 M3 19h18',
	preset: 'M3 4h18v16H3z M3 9h18 M9 9v11 M15 9v11 M3 14h18',
});
for (const [name, icon, render] of [
	['셀 세로 정렬', 'verticalAlign', showVerticalAlignment],
	['셀 배경색', 'fill', showFill],
	['표 테두리', 'borders', showBorders],
	['표 스타일 및 헤더', 'preset', showPresets],
]) {
	const trigger = iconTool(name, icon, null, () => {
		const same = styleButton === trigger;
		hideStyles();
		if (same) return;
		stylesPopup.replaceChildren();
		render();
		stylesPopup.hidden = false;
		styleButton = trigger;
		trigger.setAttribute('aria-expanded', 'true');
		const r = trigger.getBoundingClientRect();
		stylesPopup.style.left = Math.max(4, Math.min(r.left, innerWidth - stylesPopup.offsetWidth - 4)) + 'px';
		stylesPopup.style.top =
			(r.bottom + 4 + stylesPopup.offsetHeight <= innerHeight
				? r.bottom + 4
				: Math.max(4, r.top - stylesPopup.offsetHeight - 4)) + 'px';
	});
	trigger.setAttribute('aria-expanded', 'false');
	tableGroup.append(trigger);
}
document.addEventListener('pointerdown', (e) => {
	if (!stylesPopup.contains(e.target) && !tableGroup.contains(e.target)) hideStyles();
});
document.addEventListener('keydown', (e) => {
	if (e.key === 'Escape' && styleButton) {
		const trigger = styleButton;
		hideStyles();
		trigger.focus();
	}
});
const overlay = document.createElement('div');
overlay.className = 'table-overlay';
const sheet = editor.closest('.sheet');
sheet.append(overlay);
const koreanMenu = document.createElement('div');
koreanMenu.className = 'editor-context-menu';
koreanMenu.setAttribute('aria-label', '편집 바로가기');
koreanMenu.setAttribute('role', 'menu');
koreanMenu.hidden = true;
document.body.append(koreanMenu);
async function clipboardAction(label) {
	restore();
	const range = savedRange.cloneRange();
	try {
		if (label === '붙여넣기') {
			const text = await navigator.clipboard.readText();
			if (text) {
				savedRange = range;
				command('insertText', text);
			}
			return;
		}
		const table = cellStart?.closest('table');
		if (targetRect && table) {
			const rows = Array.from(table.rows, (row) =>
				Array.from(row.cells).filter((c) => c.classList.contains('selected')),
			).filter((r) => r.length);
			await navigator.clipboard.writeText(rows.map((row) => row.map((c) => c.innerText).join('\t')).join('\n'));
			if (label === '잘라내기') {
				const copy = table.cloneNode(true);
				for (const cell of copy.querySelectorAll('.selected')) {
					cell.replaceChildren(document.createElement('br'));
					cell.classList.remove('selected');
				}
				selectNode(table);
				insert(copy.outerHTML);
				clearMarked();
				cellStart = null;
			}
		} else if (!document.execCommand(label === '복사' ? 'copy' : 'cut')) {
			await navigator.clipboard.writeText(range.toString());
			if (label === '잘라내기') {
				savedRange = range;
				command('delete');
			}
		}
	} catch {
		status('클립보드 접근을 허용하거나 키보드 단축키를 사용하세요.');
	}
}
editor.addEventListener('contextmenu', (event) => {
	event.preventDefault();
	const cell = event.target.closest('td,th');
	if (!cell?.classList.contains('selected')) clearMarked();
	if (cell && (targetRect || !savedRange?.toString())) focusCell(cell);
	else remember();
	koreanMenu.replaceChildren();
	function item(label, fn, disabled = false) {
		const el = button(label, () => {
			koreanMenu.hidden = true;
			fn();
			quick();
		});
		el.setAttribute('role', 'menuitem');
		el.disabled = disabled;
		koreanMenu.append(el);
	}
	const selected = Boolean(targetRect || savedRange?.toString());
	for (const label of ['잘라내기', '복사', '붙여넣기'])
		item(label, () => clipboardAction(label), label !== '붙여넣기' && !selected);
	if (cell) {
		koreanMenu.append(document.createElement('hr'));
		for (const label of ['셀 합치기', '행 분할', '열 분할', '너비 맞춤', '행 삭제', '열 삭제'])
			item(
				label,
				() => {
					if (!targetRect) focusCell(cell);
					editTable(label);
				},
				label === '셀 합치기' && editor.querySelectorAll('td.selected,th.selected').length < 2,
			);
	} else item('전체 선택', () => run('전체 선택'));
	koreanMenu.hidden = false;
	koreanMenu.style.left = Math.max(0, Math.min(event.clientX, innerWidth - koreanMenu.offsetWidth)) + 'px';
	koreanMenu.style.top = Math.max(0, Math.min(event.clientY, innerHeight - koreanMenu.offsetHeight)) + 'px';
	quick();
});
koreanMenu.addEventListener('mousedown', (event) => event.preventDefault());
document.addEventListener('pointerdown', (event) => {
	if (!koreanMenu.contains(event.target)) koreanMenu.hidden = true;
});
document.addEventListener('keydown', (event) => {
	if (event.key === 'Escape') {
		koreanMenu.hidden = true;
		clearMarked();
		$('context').hidden = true;
		scheduleOverlay();
	}
});
let overlayKey = '',
	overlayTable,
	pendingOverlay;
function scheduleOverlay() {
	cancelAnimationFrame(pendingOverlay);
	pendingOverlay = requestAnimationFrame(drawOverlay);
}
function focusCell(cell) {
	cellStart = cell;
	savedRange = document.createRange();
	savedRange.selectNodeContents(cell);
	savedRange.collapse(true);
	restore();
}
function columnBoundaries(model, bounds) {
	const edges = Array(model.width + 1).fill(null);
	for (const { el, x, w } of model.cells) {
		const rect = el.getBoundingClientRect();
		edges[x] = rect.left - bounds.left;
		edges[x + w] = rect.right - bounds.left;
	}
	edges[0] = 0;
	edges[model.width] = bounds.width;
	// 모든 행에서 병합된 열의 내부 경계는 인접한 실제 경계 사이를 나눈다.
	for (let start = 0; start < model.width;) {
		let end = start + 1;
		while (edges[end] === null) end++;
		for (let i = start + 1; i < end; i++)
			edges[i] = edges[start] + (edges[end] - edges[start]) * (i - start) / (end - start);
		start = end;
	}
	return edges;
}
function resizeEdge(event) {
	const cell = event.target.closest('td,th');
	if (!cell || event.pointerType === 'touch') return null;
	const rect = cell.getBoundingClientRect();
	const table = cell.closest('table');
	if (Math.abs(event.clientX - rect.right) <= 4) return { cell, table, column: true, after: true };
	if (Math.abs(event.clientY - rect.bottom) <= 4) return { cell, table, column: false, after: true };
	const outer = table.getBoundingClientRect();
	if (Math.abs(event.clientX - rect.left) <= 4 && rect.left > outer.left + 4)
		return { cell, table, column: true, after: false };
	if (Math.abs(event.clientY - rect.top) <= 4 && rect.top > outer.top + 4)
		return { cell, table, column: false, after: false };
	return null;
}
let tableResize = null;
editor.addEventListener('pointermove', event => {
	if (tableResize || event.buttons) return;
	const edge = resizeEdge(event);
	editor.style.cursor = edge ? (edge.column ? 'col-resize' : 'row-resize') : '';
});
editor.addEventListener('pointerdown', event => {
	if (event.button !== 0 || tableResize) return;
	const edge = resizeEdge(event);
	if (!edge) return;
	const { table, cell, column, after } = edge;
	const bounds = table.getBoundingClientRect();
	const model = layout(table);
	const entry = model.cells.find(c => c.el === cell);
	const boundary = column ? entry.x + (after ? entry.w : 0) : entry.y + (after ? entry.h : 0);
	if (!boundary) return;
	const edges = column ? columnBoundaries(model, bounds) :
		[...Array.from(table.rows, row => row.getBoundingClientRect().top - bounds.top), bounds.height];
	const index = boundary - 1;
	const size = edges[boundary] - edges[index];
	const minimum = Math.min(size, column ? 32 : 24);
	const outer = boundary === model.width;
	let maximum = Infinity;
	if (column) maximum = outer ? Math.max(0, editor.clientWidth - parseFloat(getComputedStyle(editor).paddingRight) -
		(bounds.right - editor.getBoundingClientRect().left)) : Math.max(0, edges[boundary + 1] - edges[boundary] - 32);
	event.preventDefault();
	event.stopImmediatePropagation();
	clearMarked();
	focusCell(cell);
	const guide = document.createElement('div');
	guide.className = 'table-resize-guide';
	sheet.append(guide);
	const base = sheet.getBoundingClientRect();
	guide.style.left = bounds.left - base.left + (column ? edges[boundary] : 0) + 'px';
	guide.style.top = bounds.top - base.top + (column ? 0 : edges[boundary]) + 'px';
	guide.style.width = (column ? 2 : bounds.width) + 'px';
	guide.style.height = (column ? bounds.height : 2) + 'px';
	const origin = column ? event.clientX : event.clientY;
	function delta(e) {
		return Math.max(minimum - size, Math.min(maximum, (column ? e.clientX : e.clientY) - origin));
	}
	function move(e) {
		if (e.pointerId !== event.pointerId) return;
		guide.style.transform = (column ? 'translateX(' : 'translateY(') + delta(e) + 'px)';
	}
	function finish(e) {
		if (e.pointerId !== event.pointerId) return;
		editor.removeEventListener('pointermove', move);
		for (const type of ['pointerup','pointercancel','lostpointercapture']) editor.removeEventListener(type, finish);
		guide.remove();
		tableResize = null;
		editor.style.cursor = '';
		if (e.type !== 'pointerup' || !delta(e)) return;
		const shift = delta(e);
		changeStyle((copyModel, chosen, copy) => {
			if (!column) {
				copy.rows[index].style.height = size + shift + 'px';
				return;
			}
			const widths = edges.slice(1).map((end, i) => end - edges[i]);
			widths[index] += shift;
			if (!outer) widths[boundary] -= shift;
			const total = widths.reduce((sum, n) => sum + n, 0);
			if (outer) copy.style.width = total + 'px';
			const group = document.createElement('colgroup');
			for (const width of widths) group.appendChild(document.createElement('col')).style.width = 100 * width / total + '%';
			for (const old of copy.querySelectorAll(':scope > colgroup')) old.remove();
			copy.insertBefore(group, copy.tHead || copy.tBodies[0] || copy.tFoot);
			for (const c of copyModel.cells)
				c.el.style.width = 100 * (widths.slice(c.x, c.x + c.w).reduce((sum, n) => sum + n, 0)) / total + '%';
		});
	}
	tableResize = edge;
	editor.setPointerCapture(event.pointerId);
	editor.style.cursor = column ? 'col-resize' : 'row-resize';
	editor.addEventListener('pointermove', move);
	for (const type of ['pointerup','pointercancel','lostpointercapture']) editor.addEventListener(type, finish);
}, true);
function drawOverlay() {
	if (activePicture) {
		overlay.replaceChildren();
		overlayKey = '';
		tableGroup.hidden = true;
		return;
	}
	const cell = locateCell();
	const table = cell?.closest('table');
	tableGroup.hidden = !table;
	if (!table) {
		overlay.replaceChildren();
		overlayTable = null;
		overlayKey = '';
		return;
	}
	const bounds = table.getBoundingClientRect(),
		base = sheet.getBoundingClientRect();
	const rows = Array.from(table.rows);
	const { grid, width, height, cells } = layout(table);
	const rowEdges = rows.map((row) => row.getBoundingClientRect().top - bounds.top);
	rowEdges.push(bounds.height);
	const columnEdges = columnBoundaries({ cells, width }, bounds);
	const left = bounds.left - base.left,
		top = bounds.top - base.top;
	const active = cells.find((item) => item.el === cell);
	const range = targetRect || { x: active.x, y: active.y, endX: active.x + active.w, endY: active.y + active.h };
	const key = JSON.stringify([left, top, rowEdges, columnEdges, range, Boolean(targetRect), koreanMenu.hidden]);
	if (table === overlayTable && key === overlayKey) return;
	overlayTable = table;
	overlayKey = key;
	overlay.replaceChildren();
	overlay.style.left = left + 'px';
	overlay.style.top = top + 'px';
	const selectedCount = table.querySelectorAll('.selected').length;
	tableGroup.querySelector('[aria-label="셀 합치기"]').disabled = selectedCount < 2;
	function rail(isRow, index) {
		const axis = isRow ? '행' : '열',
			edges = isRow ? rowEdges : columnEdges;
		const first = isRow ? grid[index][0] : grid[0][index];
		const last = isRow ? grid[index][width - 1] : grid[height - 1][index];
		if (!first || !last) return;
		const choose = button('', () => {
			focusCell(first.el);
			mark(first.el, last.el);
			scheduleOverlay();
		});
		choose.className = 'table-rail ' + (isRow ? 'row' : 'column');
		choose.setAttribute('aria-label', index + 1 + axis + ' 선택');
		choose.title = choose.getAttribute('aria-label');
		choose.classList.toggle(
			'active',
			isRow ? index >= range.y && index < range.endY : index >= range.x && index < range.endX,
		);
		choose.style[isRow ? 'top' : 'left'] = edges[index] + 'px';
		choose.style[isRow ? 'height' : 'width'] = edges[index + 1] - edges[index] + 'px';
		overlay.append(choose);
		const plus = button('+', () => {
			focusCell(first.el);
			clearMarked();
			editTable(isRow ? '행 뒤 추가' : '열 뒤 추가', index + 1);
			scheduleOverlay();
		});
		plus.className = 'table-plus ' + (isRow ? 'row' : 'column');
		plus.setAttribute('aria-label', index + 1 + axis + ' 다음에 추가');
		plus.title = plus.getAttribute('aria-label');
		plus.style[isRow ? 'top' : 'left'] = edges[index + 1] + 'px';
		overlay.append(plus);
	}
	const all = button('', () => {
		focusCell(cells[0].el);
		clearMarked();
		for (const { el } of cells) el.classList.add('selected');
		targetRect = { x: 0, y: 0, endX: width, endY: height };
		quick();
	});
	all.className = 'table-rail corner';
	all.title = '표 전체 선택';
	all.setAttribute('aria-label', all.title);
	all.setAttribute('aria-pressed', String(Boolean(targetRect && selectedCount === cells.length)));
	overlay.append(all);
	for (let i = 0; i < height; i++) rail(true, i);
	for (let i = 0; i < width; i++) rail(false, i);
	if (!targetRect || !koreanMenu.hidden) return;
	const pop = document.createElement('div');
	pop.className = 'cell-menu';
	pop.setAttribute('role', 'group');
	pop.setAttribute('aria-label', '선택한 셀 도구');
	for (const action of ['셀 합치기', '행 분할', '열 분할', '너비 맞춤']) {
		const control = iconTool(action, action, action, () => {
			editTable(action);
			scheduleOverlay();
		});
		control.disabled = action === '셀 합치기' && selectedCount < 2;
		pop.append(control);
	}
	const entireRow = range.x === 0 && range.endX === width && range.endY - range.y === 1;
	const entireCol = range.y === 0 && range.endY === height && range.endX - range.x === 1;
	const entireTable = selectedCount === cells.length;
	const deletion = entireTable ? '표 삭제' : entireRow ? '행 삭제' : '열 삭제';
	const remove = iconTool(deletion, deletion, '삭제', () => {
		editTable(deletion);
		scheduleOverlay();
	});
	remove.disabled = !(entireTable || entireRow || entireCol);
	pop.append(remove);
	overlay.append(pop);
	// 선택 영역 옆에 표시하고 오른쪽 여백이 부족하면 아래에 배치한다.
	const right = columnEdges[range.endX] + 4;
	if (left + right + pop.offsetWidth <= base.width) {
		pop.style.left = right + 'px';
		pop.style.top = rowEdges[range.y] + 'px';
	} else {
		pop.style.left = Math.max(-left, Math.min(columnEdges[range.x], base.width - left - pop.offsetWidth)) + 'px';
		pop.style.top = rowEdges[range.endY] + 4 + 'px';
	}
}
new ResizeObserver(scheduleOverlay).observe(editor);
window.addEventListener('resize', scheduleOverlay);
overlay.addEventListener('mousedown', (event) => event.preventDefault());
tableGroup.addEventListener('mousedown', (event) => event.preventDefault());
const quickBar = $('context');
quickBar.classList.add('text-quick');
quickBar.setAttribute('role', 'toolbar');
quickBar.setAttribute('aria-label', '선택한 글자 서식');
document.body.append(quickBar);
for (const label of ['글꼴', '글자 크기']) {
	const original = $('tools').querySelector('select[aria-label="' + label + '"]');
	const select = original.cloneNode(true);
	select.onchange = () => {
		original.value = select.value;
		original.dispatchEvent(new Event('change'));
		quick();
	};
	quickBar.append(select);
}
for (const [action, icon] of [
	['굵게', 'bold'],
	['기울임', 'italic'],
	['밑줄', 'underline'],
	['글자색', 'color'],
	['인용문', 'quote'],
	['왼쪽 정렬', 'left'],
	['글머리 목록', 'list'],
	['링크', 'link'],
]) {
	quickBar.append(iconTool(action, icon));
}
quickBar.addEventListener('mousedown', (event) => {
	if (event.target.closest('button')) event.preventDefault();
});
function quick() {
	if (activePicture) {
		quickBar.hidden = true;
		return;
	}
	if (cellGesture) return;
	scheduleOverlay();
	const selection = getSelection();
	const switching = quickBar.contains(document.activeElement);
	const range = switching ? savedRange : selection.rangeCount ? selection.getRangeAt(0) : null;
	quickBar.hidden =
		panel.open ||
		!koreanMenu.hidden ||
		Boolean(targetRect) ||
		!range ||
		range.collapsed ||
		!editor.contains(range.commonAncestorContainer) ||
		!range.toString().trim();
	if (quickBar.hidden) return;
	const rect = range.getBoundingClientRect();
	if (rect.bottom < 0 || rect.top > innerHeight) {
		quickBar.hidden = true;
		return;
	}
	const left = rect.left + (rect.width - quickBar.offsetWidth) / 2;
	quickBar.style.left = Math.max(4, Math.min(left, innerWidth - quickBar.offsetWidth - 4)) + 'px';
	quickBar.style.top =
		(rect.top >= quickBar.offsetHeight + 8
			? rect.top - quickBar.offsetHeight - 7
			: Math.min(rect.bottom + 7, innerHeight - quickBar.offsetHeight)) + 'px';
	for (const [label, cmd] of [
		['굵게', 'bold'],
		['기울임', 'italic'],
		['밑줄', 'underline'],
	]) {
		quickBar
			.querySelector('[aria-label="' + label + '"]')
			.setAttribute('aria-pressed', String(document.queryCommandState(cmd)));
	}
}
document.addEventListener(
	'scroll',
	() => {
		koreanMenu.hidden = true;
		quick();
	},
	true,
);
window.addEventListener('resize', quick);
document.addEventListener('selectionchange', () => {
	if (panel.open) return;
	remember();
	quick();
});
document.addEventListener('pointerdown', (e) => {
	if (!editor.contains(e.target)) remember();
});
document.addEventListener('keydown', (e) => {
	if (composing || e.isComposing) return;

	if (panel.open) return;
	if ((e.ctrlKey || e.metaKey) && !e.altKey && editor.contains(document.activeElement)) {
		const key = e.key.toLowerCase();
		const shortcuts = {
			b: '굵게',
			i: '기울임',
			u: '밑줄',
			k: '링크',
			a: '전체 선택',
			z: '실행 취소',
			y: '다시 실행',
		};
		const action = e.shiftKey ? (key === 'z' ? '다시 실행' : null) : shortcuts[key];
		if (action) {
			e.preventDefault();
			remember();
			run(action);
			quick();
			return;
		}
	}
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
		e.preventDefault();
		run('문서 저장');
	}
	if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f' && editor.contains(document.activeElement)) {
		e.preventDefault();
		run('찾기·바꾸기');
	}
});
editor.addEventListener('keyup', (e) => {
	if (composing || e.isComposing || e.key !== ' ') return;
	remember();
	const sel = getSelection(),
		n = sel.anchorNode;
	if (!sel.isCollapsed || n?.nodeType !== 3 || n.parentElement.closest('a,code,pre')) return;
	const m = n.data.slice(0, sel.anchorOffset).match(/https?:\/\/[^\s]+(?=[\s\u00a0]$)/);
	if (!m || !validUrl(m[0])) return;
	const r = document.createRange();
	r.setStart(n, m.index);
	r.setEnd(n, sel.anchorOffset);
	savedRange = r;
	insert('<a href="' + escapeText(m[0]) + '">' + escapeText(m[0]) + '</a>&nbsp;');
});

if (embedded) {
	document.documentElement.classList.add('embedded');
	if (!draftKey) {
		status('문서를 입력하세요.');
	}
}
// 선택 장식은 본문 밖에 두어 저장되는 HTML에 섞이지 않게 한다.
let activePicture = null,
	resizeGesture = null;
const pictureFrame = document.createElement('div');
pictureFrame.className = 'picture-frame';
pictureFrame.hidden = true;
document.body.append(pictureFrame);
const pictureBar = document.createElement('div');
pictureBar.className = 'picture-bar';
pictureBar.setAttribute('role', 'toolbar');
pictureBar.setAttribute('aria-label', '이미지 빠른 도구');
pictureFrame.append(pictureBar);
Object.assign(iconPaths, {
	smallImage: 'M3 3h18 M3 21h18 M7 7h10v10H7z',
	originalImage: 'M3 3h18 M3 21h18 M5 7h14v10H5z',
	wideImage: 'M3 3h18 M3 21h18 M2 7h20v10H2z',
	trash: 'M3 6h18 M8 6V3h8v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
});
function pictureBox(img) {
	return img.parentElement?.tagName === 'FIGURE' ? img.parentElement : img;
}
function selectPicture(img) {
	activePicture = img;
	if (img) {
		selectNode(img);
		quickBar.hidden = true;
		clearMarked();
		overlay.replaceChildren();
		overlayKey = '';
		tableGroup.hidden = true;
	}
	positionPicture();
}
function positionPicture() {
	if (!activePicture || !editor.contains(activePicture)) {
		activePicture = null;
		pictureFrame.hidden = true;
		return;
	}
	const r = activePicture.getBoundingClientRect();
	pictureFrame.hidden = r.bottom < 0 || r.top >= innerHeight || r.width <= 0;
	if (pictureFrame.hidden) return;
	Object.assign(pictureFrame.style, {
		left: r.left + 'px',
		top: r.top + 'px',
		width: r.width + 'px',
		height: r.height + 'px',
	});
	const barWidth = pictureBar.offsetWidth;
	pictureBar.style.left =
		Math.max(3, Math.min(r.left + (r.width - barWidth) / 2, innerWidth - barWidth - 3)) - r.left + 'px';
	pictureBar.style.top = (r.top >= pictureBar.offsetHeight + 8 ? -pictureBar.offsetHeight - 7 : 3) + 'px';
	alignButton.hidden = activePicture.dataset.size !== 'small';
	const align = activePicture.dataset.align || 'left';
	alignButton.querySelector('path').setAttribute('d', iconPaths[align]);
	alignButton.title = '이미지 정렬 · ' + { left: '왼쪽', center: '가운데', right: '오른쪽' }[align];
	for (const mode of pictureBar.querySelectorAll('[data-size]'))
		mode.setAttribute('aria-pressed', String(mode.dataset.size === activePicture.dataset.size));
}
function editPicture(change) {
	if (!activePicture) return;
	const index = Array.from(editor.querySelectorAll('img')).indexOf(activePicture);
	const box = pictureBox(activePicture),
		copy = box.cloneNode(true);
	const img = copy.matches('img') ? copy : copy.querySelector('img');
	const result = change(img, copy) ?? copy;
	selectNode(box);
	insert(result.outerHTML);
	selectPicture(editor.querySelectorAll('img')[index]);
}
function tool(label, icon, fn) {
	pictureBar.append(iconTool(label, icon, null, fn));
}
const alignButton = iconTool('이미지 정렬', 'left', null, () =>
	editPicture((img) => {
		const next = { left: 'center', center: 'right', right: 'left' }[img.dataset.align || 'left'];
		img.dataset.align = next;
		img.style.display = 'block';
		img.style.marginInlineStart = next === 'left' ? '0' : 'auto';
		img.style.marginInlineEnd = next === 'right' ? '0' : 'auto';
	}),
);
pictureBar.append(alignButton);
for (const [label, icon, mode] of [
	['작게', 'smallImage', 'small'],
	['문서 너비', 'originalImage', 'document'],
	['문서 여백 없이 채우기', 'wideImage', 'full'],
]) {
	const control = iconTool(label, icon, null, () =>
		editPicture((img) => {
			img.removeAttribute('width');
			img.removeAttribute('height');
			img.dataset.size = mode;
			img.style.width = mode === 'small' ? '75%' : '100%';
			img.style.height = 'auto';
		}),
	);
	control.dataset.size = mode;
	pictureBar.append(control);
}
function deletePicture() {
	if (!activePicture) return;
	selectNode(pictureBox(activePicture));
	activePicture = null;
	command('delete');
	positionPicture();
}
tool('이미지 삭제', 'trash', deletePicture);
for (const corner of ['nw', 'ne', 'sw', 'se']) {
	const grip = document.createElement('span');
	grip.className = 'picture-grip ' + corner;
	grip.onpointerdown = (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		grip.setPointerCapture(e.pointerId);
		const rect = activePicture.getBoundingClientRect();
		resizeGesture = {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY,
			w: rect.width,
			h: rect.height,
			mode: activePicture.dataset.size,
			width: activePicture.style.width,
			height: activePicture.style.height,
		};
	};
	grip.onpointermove = (e) => {
		if (resizeGesture?.id !== e.pointerId) return;
		const g = resizeGesture,
			dx = (e.clientX - g.x) * (corner.endsWith('w') ? -1 : 1),
			dy = (e.clientY - g.y) * (corner.startsWith('n') ? -1 : 1);
		const scale = 1 + (dx * g.w + dy * g.h) / (g.w * g.w + g.h * g.h);
		delete activePicture.dataset.size;
		activePicture.style.width = Math.max(24, Math.round(g.w * scale)) + 'px';
		activePicture.style.height = 'auto';
		positionPicture();
	};
	function end(commit) {
		if (!resizeGesture || !activePicture) return;
		const width = activePicture.style.width;
		if (resizeGesture.mode) activePicture.dataset.size = resizeGesture.mode;
		activePicture.style.width = resizeGesture.width;
		activePicture.style.height = resizeGesture.height;
		resizeGesture = null;
		if (commit)
			editPicture((img) => {
				delete img.dataset.size;
				img.style.width = width;
				img.style.height = 'auto';
			});
		else positionPicture();
	}
	grip.onpointerup = () => end(true);
	grip.onpointercancel = () => end(false);
	pictureFrame.append(grip);
}
pictureFrame.addEventListener('mousedown', (e) => e.preventDefault());
editor.addEventListener('click', (e) => {
	if (e.target.matches('img')) {
		e.preventDefault();
		selectPicture(e.target);
	}
});
document.addEventListener('pointerdown', (e) => {
	if (activePicture && !pictureFrame.contains(e.target) && !panel.contains(e.target) && e.target !== activePicture)
		selectPicture(null);
});
document.addEventListener('keydown', (e) => {
	if (!activePicture || panel.open || e.isComposing) return;
	if (e.key === 'Escape') {
		selectPicture(null);
		return;
	}
	if (['Backspace', 'Delete'].includes(e.key)) {
		e.preventDefault();
		deletePicture();
	}
});
document.addEventListener('scroll', positionPicture, true);
editor.addEventListener('load', positionPicture, true);
new ResizeObserver(positionPicture).observe(editor);
window.koreanEditor = {
	getHTML() {
		return clean(editor.innerHTML);
	},
	setHTML(html) {
		editor.innerHTML = clean(html || '');
		savedRange = null;
		clearMarked();
		cellStart = null;
		dirty = false;
		const text = editor.innerText.trim();
		$('count').textContent = Array.from(text).length + '자 · ' + (text ? text.split(/\s+/).length : 0) + '어절';
	},
	flush: persist,
};
if (!embedded) {
	$('save-example').hidden = false;
	$('save-example-button').onclick = () => {
		$('saved-html').textContent = window.koreanEditor.getHTML();
	};
}
