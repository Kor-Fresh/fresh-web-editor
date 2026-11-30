# Fresh Web Editor

한국어 문서 편집기입니다. React, Vue 3 또는 일반 JavaScript에서 사용할 수 있습니다. 미리보기는 프로젝트 루트의 index.html을 브라우저로 열면 됩니다.

## 설치

npm 레지스트리에 공개한 뒤에는 사용하는 프로젝트에서 다음과 같이 설치합니다.

```sh
npm i fresh-web-editor
```

공개 전에는 편집기 프로젝트에서 `npm pack`을 실행하고, 사용하는 프로젝트에서 생성된 설치 파일을 지정합니다.

```sh
npm i "C:/FRESH/Souece/fresh-web-editor/fresh-web-editor-0.1.0.tgz"
```

Git 저장소에 올린 후에는 `npm i git+https://github.com/<소유자>/<저장소>.git#<태그 또는 브랜치>`로 설치할 수 있습니다. 소스에서 설치할 때 prepare 단계가 편집기 화면과 스타일을 패키지로 빌드합니다. React와 Vue는 선택적 의존성으로, 사용하는 컴포넌트에 해당하는 프레임워크만 필요합니다.

## 사용 예시

React에서 사용한다.

```jsx
import { useState } from 'react';
import { Editor } from 'fresh-web-editor/react';

export default function DocumentForm() {
  const [html, setHtml] = useState('');
  return <Editor value={html} onChange={setHtml} />;
}
```

Vue 3에서 사용한다.

```vue
<script setup>
import { ref } from 'vue';
import { Editor } from 'fresh-web-editor/vue';
const html = ref('');
</script>
<template><Editor v-model="html" /></template>
```

두 컴포넌트는 HTML 문자열을 전달한다. 브라우저 임시저장이 필요한 경우 문서와 사용자별로 구분한 draftKey를 전달한다. 서버 저장과 첨부파일 업로드는 사용하는 앱에서 담당한다. 편집기는 내부 프레임에 화면을 구성하므로 운영 서비스의 콘텐츠 보안 정책에서 인라인 스크립트와 스타일을 제한하는 경우 별도 검증이 필요하다.

## 데모 분석과 구현 범위

TinyMCE 공식 데모의 플러그인 목록과 초기화 설정을 기준으로 기능을 분류했다. 편집 코드는 이 프로젝트에서 독립적으로 작성했다.

| 영역 | 현재 구현 |
| --- | --- |
| 문서 | 새 문서, HTML·텍스트 열기, HTML 저장, 브라우저 임시저장·복구, 미리보기, A4 인쇄 |
| 본문 편집 | 실행 취소·다시 실행, 찾기·바꾸기, 단락·제목, 글꼴·크기·색상, 강조, 위·아래 첨자, 목록, 들여쓰기, 정렬, 줄 간격, 쓰기 방향 |
| 삽입 | 링크·자동 링크·문서 내 위치, 그림, 미디어 파일 주소, 날짜·시각, 특수문자·이모지, 접기 영역, 코드 블록, 구분선·페이지 나누기 |
| 표 | 격자 또는 행·열 수 입력, 행·열 추가·삭제, 셀 병합·분할, 표 안에서 Tab 이동, 구매 내역표 |
| 편집 보조 | 선택한 글자와 표에 맞는 도구, 문단 경계·숨은 문자 확인, 글자·어절 수, HTML 원본 |

공식 데모의 외부 CSS 클래스 가져오기, 목록의 세부 번호 양식, 외부 서비스 동영상 자동 임베드까지 같은 수준으로 구현한 것은 아니다. 찾기 기능은 연속된 텍스트 단위로 동작한다. 공개 배포 전에는 한글 입력기 조합 중 삭제·되돌리기, 한글·엑셀 붙여넣기, 모바일 선택, 대형 표와 여러 페이지 인쇄를 별도로 검증한다.

분석 대상은 [TinyMCE 공식 데모](https://www.tiny.cloud/docs/tinymce/latest/full-featured-open-source-demo/)이다.
