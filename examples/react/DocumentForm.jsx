import { useState } from 'react';
import { Editor } from 'fresh-web-editor/react';

export default function DocumentForm() {
	const [html, setHtml] = useState('<p>문서를 편집해 보세요.</p>');
	const [savedHtml, setSavedHtml] = useState(null);

	function saveDocument() {
		setSavedHtml(html);
	}

	return (
		<section>
			<Editor value={html} onChange={setHtml} />
			<button type="button" onClick={saveDocument}>저장하기</button>
			<h2>저장한 HTML</h2>
			<pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}><code>{savedHtml ?? '저장하면 HTML 코드가 표시됩니다.'}</code></pre>
		</section>
	);
}
