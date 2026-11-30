# Fresh Web Editor

[English](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/README.md) · [한국어](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/docs/README.ko.md) · [简体中文](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/docs/README.zh-CN.md)

Fresh Web Editor is a rich text editor with a Korean interface for React, Vue 3, and plain JavaScript. For a standalone preview, open `index.html` from the repository root in a browser.

![Fresh Web Editor with its Korean formatting toolbar and a sample meeting document](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/editor-preview.png)

## Editing tools

Select text to change its formatting.

![Select text to change its formatting.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/text-quick-toolbar.png)

Select an inserted image to align, resize, or delete it.

![Select an inserted image to align, resize, or delete it.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/image-quick-toolbar.png)

Use the + on the left to insert a row and the + at the top to insert a column.

![Use the + on the left to insert a row and the + at the top to insert a column.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/table-insertion.gif)

Select cells to open the table tools for merging, splitting, and adjusting widths.

![Select cells to open the table tools for merging, splitting, and adjusting widths.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/cell-quick-toolbar.png)

## Run an example

With Node.js 22 and npm installed, clone the repository.

```sh
git clone https://github.com/Kor-Fresh/fresh-web-editor.git
cd fresh-web-editor
```

Start either example from the repository root. Each app builds the local editor package when its development server starts.

### React

```sh
cd examples/react
npm install
npm run dev
```

### Vue 3

```sh
cd examples/vue
npm install
npm run dev
```

Open the local URL printed in the terminal, edit the document, and click **저장하기** (Save). The **저장한 HTML** (Saved HTML) section shows the markup as it was when you clicked. To run both apps at once, use separate terminals.

## Install in an existing project

The components support React 18 or 19 and Vue 3.3 or later in the 3.x series.

```sh
npm install fresh-web-editor
```

## React integration

Save the following component as `src/DocumentForm.jsx`. The editor passes the current HTML to `onChange` after each edit. The Save button copies that value into `savedHtml`. [React example source](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/examples/react/DocumentForm.jsx)

```jsx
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
```

Render the form in `src/App.jsx`.

```jsx
import DocumentForm from './DocumentForm.jsx';

export default function App() {
  return <DocumentForm />;
}
```

## Vue 3 integration

Save the following component as `src/DocumentForm.vue`. The editor updates the HTML through `v-model`. The Save button’s `@click` handler copies it into `savedHtml`. [Vue example source](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/examples/vue/DocumentForm.vue)

```vue
<script setup>
import { ref } from 'vue';
import { Editor } from 'fresh-web-editor/vue';

const html = ref('<p>문서를 편집해 보세요.</p>');
const savedHtml = ref(null);

function saveDocument() {
	savedHtml.value = html.value;
}
</script>

<template>
	<section>
		<Editor v-model="html" />
		<button type="button" @click="saveDocument">저장하기</button>
		<h2>저장한 HTML</h2>
		<pre style="white-space: pre-wrap; overflow-wrap: anywhere"><code>{{ savedHtml ?? '저장하면 HTML 코드가 표시됩니다.' }}</code></pre>
	</section>
</template>
```

Render the form in `src/App.vue`.

```vue
<script setup>
import DocumentForm from './DocumentForm.vue';
</script>

<template>
  <DocumentForm />
</template>
```

## Check the saved HTML

Start your app’s development server (`npm run dev` in a standard Vite project). Click **저장하기** with the initial document to see `<p>문서를 편집해 보세요.</p>` below the button. Edit the text again. The output keeps its previous value until you click Save again.

Both examples keep the saved HTML in component state. To persist it on a server, send the HTML string to your app’s save endpoint from `saveDocument`. The host app also handles attachment uploads. For browser drafts, supply a `draftKey` unique to the user and document.

In the standalone [preview](index.html), **문서 저장** at the top downloads an HTML file. **저장하기** below the editor displays the code on screen. The embedded editor uses an iframe, so test it against your production content security policy if inline scripts or styles are restricted.

## Editor features

The feature groups follow the plugin list and configuration of the [TinyMCE demo](https://www.tiny.cloud/docs/tinymce/latest/full-featured-open-source-demo/). The editor implementation was written independently for this project.

| Area | Features |
| --- | --- |
| Documents | Create documents, open HTML or text, save HTML, save and restore browser drafts, preview, and print on A4 paper |
| Editing | Undo and redo, find and replace, paragraphs and headings, fonts, sizes, colors, highlights, superscript and subscript, lists, indentation, alignment, line spacing, and text direction |
| Insertion | Links, automatic links, anchors, images, media URLs, dates and times, symbols and emoji, collapsible sections, code blocks, horizontal rules, and page breaks |
| Tables | Insert via a grid or row and column counts, add or delete rows and columns, merge or split cells, navigate with Tab, and insert a purchase details table |
| Editing aids | Contextual tools for selections and tables, paragraph boundaries, hidden characters, character and word counts, and HTML source |

Importing external CSS classes, advanced list numbering, and automatic embedding of third-party videos have limited support compared with the reference demo. Find operates on contiguous runs of text. Before a production rollout, test deletion and undo during Korean IME composition, pasting from Hancom Hangul and Excel, mobile text selection, large tables, and multi-page printing.
