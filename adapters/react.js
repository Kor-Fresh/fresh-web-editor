import { createElement, useEffect, useRef } from 'react';
import { mountEditor } from '../core.js';

export function Editor({ value = '', onChange, draftKey, label, ...props }) {
	const host = useRef(null);
	const editor = useRef(null);
	const latest = useRef({ value, onChange });
	useEffect(() => {
		latest.current = { value, onChange };
	}, [value, onChange]);
	useEffect(() => {
		editor.current = mountEditor(host.current, {
			value: latest.current.value,
			draftKey,
			label,
			onChange: (html) => latest.current.onChange?.(html),
		});
		return () => {
			editor.current.destroy();
			editor.current = null;
		};
	}, [draftKey, label]);
	useEffect(() => {
		editor.current?.setHTML(value);
	}, [value]);
	return createElement('div', { ...props, ref: host });
}
export default Editor;
