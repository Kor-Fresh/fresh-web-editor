# Fresh Web Editor

[English](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/README.md) · [한국어](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/docs/README.ko.md) · [简体中文](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/docs/README.zh-CN.md)

한국어 문서 편집기입니다. React, Vue 3 또는 일반 JavaScript에서 사용할 수 있습니다. 미리보기는 프로젝트 루트의 index.html을 브라우저로 열면 됩니다.

![한국어 서식 도구와 회의록 예시가 표시된 Fresh Web Editor](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/editor-preview.png)

## 편집 도구

본문을 선택하면 글꼴과 서식을 바꾸는 퀵툴바가 나타납니다.

![본문을 선택하면 글꼴과 서식을 바꾸는 퀵툴바가 나타납니다.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/text-quick-toolbar.png)

삽입한 이미지를 선택하면 정렬, 크기 변경, 삭제 도구가 나타납니다.

![삽입한 이미지를 선택하면 정렬, 크기 변경, 삭제 도구가 나타납니다.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/image-quick-toolbar.png)

표 왼쪽의 +를 누르면 행이, 위쪽의 +를 누르면 열이 추가됩니다.

![표 왼쪽의 +를 누르면 행이, 위쪽의 +를 누르면 열이 추가됩니다.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/table-insertion.gif)

셀을 선택하면 합치기, 분할, 너비 맞춤 도구가 나타납니다.

![셀을 선택하면 합치기, 분할, 너비 맞춤 도구가 나타납니다.](https://raw.githubusercontent.com/Kor-Fresh/fresh-web-editor/main/docs/images/cell-quick-toolbar.png)

## 기존 프로젝트에 설치

기존 React 18·19 또는 Vue 3.3 이상(3.x) 프로젝트에 설치합니다.

```sh
npm install fresh-web-editor
```

## npm 설치 없이 일반 HTML에서 사용하기

저장소 루트에서 `node scripts/build.mjs`를 한 번 실행하면 `dist/document.js`가 생성됩니다. 이 파일과 `core.js`를 아래 구조로 웹사이트에 복사하세요. 같은 버전의 빌드 파일이 이미 있다면 바로 복사하면 됩니다.

```text
index.html
fresh-web-editor/
  core.js
  dist/document.js
```

아래 코드를 `index.html`로 저장하고 로컬 또는 배포한 웹 서버의 주소로 여세요. 내용을 편집한 뒤 **HTML 확인**을 누르면 현재 문서의 HTML을 볼 수 있습니다.

```html
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Fresh Web Editor</title>
</head>
<body>
  <div id="editor" style="height: 600px"></div>
  <button type="button" id="show-html">HTML 확인</button>
  <pre id="output"></pre>

  <script type="module">
    import { mountEditor } from './fresh-web-editor/core.js';

    const editor = mountEditor(document.querySelector('#editor'), {
      value: '<p>문서를 편집해 보세요.</p>'
    });

    document.querySelector('#show-html').addEventListener('click', () => {
      document.querySelector('#output').textContent = editor.getHTML();
    });
  </script>
</body>
</html>
```

독립형 편집기는 저장소 원본의 `index.html`, `editor.js`, `editor.css`를 같은 폴더에 두고 `index.html`을 더블클릭하면 서버 없이 열 수 있습니다.

## React 프로젝트

아래 코드를 앱의 `src/DocumentForm.jsx`에 저장합니다. `onChange`는 편집할 때마다 현재 HTML을 전달하고, **저장하기** 버튼은 클릭한 시점의 값을 `savedHtml`에 보관합니다. [React 예제 파일](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/examples/react/DocumentForm.jsx)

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

`src/App.jsx`에서 다음과 같이 표시합니다.

```jsx
import DocumentForm from './DocumentForm.jsx';

export default function App() {
  return <DocumentForm />;
}
```

## Vue 3 프로젝트

아래 코드를 앱의 `src/DocumentForm.vue`에 저장합니다. `v-model`로 편집 중인 HTML을 받고, **저장하기** 버튼의 `@click`에서 출력할 값을 갱신합니다. [Vue 예제 파일](https://github.com/Kor-Fresh/fresh-web-editor/blob/main/examples/vue/DocumentForm.vue)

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

`src/App.vue`에서 다음과 같이 표시합니다.

```vue
<script setup>
import DocumentForm from './DocumentForm.vue';
</script>

<template>
  <DocumentForm />
</template>
```

## 저장 결과 확인

앱의 개발 서버를 실행합니다(Vite 기본 프로젝트에서는 `npm run dev`). 초기 본문 그대로 **저장하기**를 누르면 버튼 아래 **저장한 HTML**에 `<p>문서를 편집해 보세요.</p>`가 코드로 표시됩니다. 본문을 수정하면 이전 출력이 유지되고, 다시 저장하면 새 HTML이 표시됩니다.

두 예제는 저장 결과를 컴포넌트 상태에 보관합니다. 서버에 보관하려면 각 예제의 `saveDocument`에서 현재 HTML을 앱의 저장 API로 전달합니다.

편집기 저장소에서는 [미리보기](../index.html)를 브라우저로 열어 같은 동작을 확인할 수 있습니다. 상단의 **문서 저장**은 HTML 파일을 내려받고, 편집기 아래의 **저장하기**는 코드를 화면에 표시합니다.

두 컴포넌트는 HTML 문자열을 전달한다. 브라우저 임시저장이 필요한 경우 문서와 사용자별로 구분한 draftKey를 전달한다. 서버 저장과 첨부파일 업로드는 사용하는 앱에서 담당한다. 편집기는 내부 프레임에 화면을 구성하므로 운영 서비스의 콘텐츠 보안 정책에서 인라인 스크립트와 스타일을 제한하는 경우 별도 검증이 필요하다.

## 편집기 기능

| 영역 | 현재 구현 |
| --- | --- |
| 문서 | 새 문서, HTML·텍스트 열기, HTML 저장, 브라우저 임시저장·복구, 미리보기, A4 인쇄 |
| 본문 편집 | 실행 취소·다시 실행, 찾기·바꾸기, 단락·제목, 글꼴·크기·색상, 강조, 위·아래 첨자, 목록, 들여쓰기, 정렬, 줄 간격, 쓰기 방향 |
| 삽입 | 링크·자동 링크·문서 내 위치, 그림, 미디어 파일 주소, 날짜·시각, 특수문자·이모지, 접기 영역, 코드 블록, 구분선·페이지 나누기 |
| 표 | 격자 또는 행·열 수 입력, 행·열 추가·삭제, 셀 병합·분할, 표 안에서 Tab 이동, 구매 내역표 |
| 편집 보조 | 선택한 글자와 표에 맞는 도구, 문단 경계·숨은 문자 확인, 글자·어절 수, HTML 원본 |

외부 CSS 클래스 가져오기, 목록 번호 세부 설정, 외부 동영상 자동 삽입은 지원이 제한적이다. 찾기 기능은 연속된 텍스트 단위로 동작한다. 공개 배포 전에는 한글 입력기 조합 중 삭제·되돌리기, 한글·엑셀 붙여넣기, 모바일 선택, 대형 표와 여러 페이지 인쇄를 별도로 검증한다.
