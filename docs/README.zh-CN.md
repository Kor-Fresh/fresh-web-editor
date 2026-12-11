# Fresh Web Editor

[English](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/README.md) · [한국어](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/docs/README.ko.md) · [简体中文](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/docs/README.zh-CN.md)

Fresh Web Editor 是一款采用韩语界面的富文本编辑器，可用于 React、Vue 3 和原生 JavaScript 项目。在浏览器中打开仓库根目录的 `index.html` 即可预览独立版编辑器。

![Fresh Web Editor 的韩语格式工具栏和会议记录示例](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/editor-preview.png)

## 编辑工具

选中文字即可打开格式工具栏。

![选中文字即可打开格式工具栏。](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/text-quick-toolbar.png)

选中插入的图片即可调整对齐方式、改变大小或删除图片。

![选中插入的图片即可调整对齐方式、改变大小或删除图片。](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/image-quick-toolbar.png)

点击表格左侧的 + 添加一行，点击顶部的 + 添加一列。

![点击表格左侧的 + 添加一行，点击顶部的 + 添加一列。](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/table-insertion.gif)

选中单元格即可打开合并、拆分和调整宽度的工具。

![选中单元格即可打开合并、拆分和调整宽度的工具。](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/cell-quick-toolbar.png)

## 安装到现有项目

组件支持 React 18、React 19，以及 Vue 3.3 及以上的 3.x 版本。

```sh
npm install fresh-web-editor
```

## 在普通 HTML 中使用（无需 npm）

在仓库根目录运行一次 `node scripts/build.mjs`，生成 `dist/document.js`。将该文件和 `core.js` 按以下结构复制到网站中。如果已有同一版本的构建文件，可以直接复制。

```text
index.html
fresh-web-editor/
  core.js
  dist/document.js
```

将以下代码保存为 `index.html`，通过本地或已部署的 Web 服务器访问。编辑文档后，点击**查看 HTML** 即可查看当前内容的 HTML。

```html
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fresh Web Editor</title>
</head>
<body>
  <div id="editor" style="height: 600px"></div>
  <button type="button" id="show-html">查看 HTML</button>
  <pre id="output"></pre>

  <script type="module">
    import { mountEditor } from './fresh-web-editor/core.js';

    const editor = mountEditor(document.querySelector('#editor'), {
      value: '<p>请编辑这篇文档。</p>'
    });

    document.querySelector('#show-html').addEventListener('click', () => {
      document.querySelector('#output').textContent = editor.getHTML();
    });
  </script>
</body>
</html>
```

如需直接从本地文件打开独立版编辑器，请将仓库原有的 `index.html`、`editor.js` 和 `editor.css` 放在同一目录中，然后用浏览器打开该 `index.html`。

## 在 React 中使用

将以下组件保存为 `src/DocumentForm.jsx`。每次编辑后，`onChange` 都会收到当前 HTML。点击保存按钮时，组件将此值复制到 `savedHtml`。[React 示例源码](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/examples/react/DocumentForm.jsx)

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

在 `src/App.jsx` 中显示表单。

```jsx
import DocumentForm from './DocumentForm.jsx';

export default function App() {
  return <DocumentForm />;
}
```

## 在 Vue 3 中使用

将以下组件保存为 `src/DocumentForm.vue`。编辑器通过 `v-model` 更新当前 HTML，保存按钮的 `@click` 处理函数将其复制到 `savedHtml`。[Vue 示例源码](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/examples/vue/DocumentForm.vue)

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

在 `src/App.vue` 中显示表单。

```vue
<script setup>
import DocumentForm from './DocumentForm.vue';
</script>

<template>
  <DocumentForm />
</template>
```

## 查看保存结果

启动应用的开发服务器（标准 Vite 项目使用 `npm run dev`）。保留初始正文并点击 **저장하기**，按钮下方会显示 `<p>문서를 편집해 보세요.</p>`。继续编辑正文时，已显示的代码会保留上一次保存的值，直到再次点击保存。

两个示例均将 HTML 保存在组件状态中。要保存到服务器，可在 `saveDocument` 中将 HTML 字符串发送到应用的保存接口。附件上传也由应用处理。如需在浏览器中保存草稿，请为每个用户的每篇文档设置唯一的 `draftKey`。

在独立版[预览页面](../index.html)中，顶部的 **문서 저장**（保存文档）会下载 HTML 文件，编辑器下方的 **저장하기** 会在页面上显示代码。嵌入式编辑器使用 iframe。如果生产环境的内容安全策略限制内联脚本或样式，请在该策略下验证编辑器。

## 编辑器功能

| 类别 | 已实现功能 |
| --- | --- |
| 文档 | 新建文档、打开 HTML 或文本、保存 HTML、在浏览器中保存和恢复草稿、预览、A4 打印 |
| 正文编辑 | 撤销与重做、查找与替换、段落与标题、字体、字号、颜色、高亮、上下标、列表、缩进、对齐、行距和文字方向 |
| 插入 | 链接、自动链接、文档内锚点、图片、媒体地址、日期与时间、特殊字符与表情符号、折叠区域、代码块、分隔线和分页符 |
| 表格 | 通过网格或指定行列数插入表格、增删行列、合并与拆分单元格、使用 Tab 键切换单元格、插入采购明细表 |
| 编辑辅助 | 文本选区和表格的上下文工具、段落边界、隐藏字符、字符数与词数统计、HTML 源码 |

外部 CSS 类导入、列表编号细节和第三方视频自动嵌入的支持有限。查找功能在连续文本片段内匹配。用于生产环境前，请验证韩语输入法组字时的删除与撤销、从韩文文字处理软件 Hancom Hangul 和 Excel 粘贴、移动端文本选择、大型表格及多页打印。
