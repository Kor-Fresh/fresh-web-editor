import editorDocument from './dist/document.js';

export function mountEditor(container, { value = '', onChange, draftKey, label = '문서 편집기' } = {}) {
	const frame = container.ownerDocument.createElement('iframe');
	frame.title = label;
	frame.setAttribute('allowfullscreen', '');
	frame.style.cssText = 'display:block;width:100%;height:100%;min-height:24rem;border:0';
	if (draftKey) frame.dataset.draftKey = draftKey;
	let current = value;
	let runtime;
	function changed(event) {
		current = event.detail;
		onChange?.(current);
	}
	function ready() {
		runtime = frame.contentWindow.koreanEditor;
		if (!runtime) return;
		runtime.setHTML(current);
		frame.contentDocument.addEventListener('editor-change', changed);
	}
	frame.addEventListener('load', ready);
	frame.srcdoc = editorDocument;
	container.append(frame);
	return {
		getHTML: () => runtime?.getHTML() ?? current,
		setHTML(html) {
			if (current === html) return;
			current = html;
			runtime?.setHTML(html);
		},
		destroy() {
			frame.removeEventListener('load', ready);
			frame.contentDocument?.removeEventListener('editor-change', changed);
			runtime?.flush();
			frame.remove();
			runtime = undefined;
		},
	};
}
