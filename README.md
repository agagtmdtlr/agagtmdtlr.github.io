# 게임 · 3D 아트 포트폴리오

<https://agagtmdtlr.github.io/>

빌드 과정이 없는 정적 사이트입니다. `main`에 올리면 GitHub Pages가 그대로 공개합니다.

## 내용 바꾸기

| 바꿀 것 | 파일 |
|---|---|
| 이름, 첫 화면 문구, 소개, 연락처 | `content/site.json` |
| 작품 | `content/works.json` |
| 색과 글꼴 | `assets/css/style.css` 맨 위 `:root` |
| 3D 모델(GLB) | `assets/models/` |
| 이미지 | `assets/images/` |
| 링크 미리보기 그림 (1200×630 JPG) | `assets/images/link-preview.jpg` |

`content/site.json`의 `notice`를 빈 문자열로 바꾸면 첫 화면의 "구성 중" 안내가 사라집니다.

## 작품 추가하기

`content/works.json`에 항목을 하나 추가합니다. 적힌 순서대로 화면에 나옵니다. 분류 단추는 `category` 값으로 자동으로 생깁니다.

```json
{
  "id": "my-game",
  "title": "작품 이름",
  "category": "게임",
  "year": "2026",
  "summary": "한두 문장 설명",
  "color": "#8fd6e8",
  "cover": "assets/images/my-game.webp",
  "featured": true,
  "role": "맡은 역할",
  "tools": ["Unity", "Blender"],
  "links": [{ "label": "플레이하기", "url": "https://example.com" }],
  "media": [],
  "sections": [{ "title": "내가 한 일", "text": "설명" }]
}
```

- `id`는 주소에 쓰입니다. 영문 소문자, 숫자, `-`만 쓰고 겹치지 않게 합니다.
- `cover`는 16:10 비율이 잘 맞습니다. 그림이 아직 없으면 `cover`를 빼고 `coverText`에 짧은 글을 적으면 카드에 그 글이 나옵니다.
- `featured`가 `true`인 작품은 목록에서 한 줄 전체를 차지합니다.
- `hidden`이 `true`인 작품은 첫 화면과 "다음 작품"에 나오지 않습니다. 주소를 알면 열 수 있습니다. 예시 작품 셋이 이렇게 숨겨져 있습니다. 첫 화면 작품이 4개보다 적으면 분류 단추도 숨습니다.

`media`에는 네 가지를 넣을 수 있습니다.

```json
{ "type": "model", "src": "assets/models/a.glb", "poster": "assets/images/a.webp", "alt": "설명" }
{ "type": "image", "src": "assets/images/a.webp", "alt": "설명", "caption": "캡션" }
{ "type": "video", "src": "assets/videos/a.mp4", "poster": "assets/images/a.webp", "loop": true }
{ "type": "youtube", "id": "영상 ID", "alt": "영상 제목" }
```

영상의 `loop`는 선택입니다. `true`면 소리 없이 자동으로 되풀이합니다. `sections`의 항목에도 같은 모양의 `media`를 넣으면 그 설명 아래에 나옵니다.

`sections`의 항목은 `text` 대신 `why`, `how`, `result`로 나눠 적을 수 있습니다. 짧은 항목은 `points`에 `{ "label": "이름", "text": "설명" }`으로 적습니다. 항목에 `group`을 적으면 그 항목 위에 묶음 이름과 구분선이 나옵니다. `more`를 `true`로 적은 항목이 이어지면 "다른 기능 더 보기"로 접힙니다.

아래 항목은 선택입니다. 적은 것만 화면에 나옵니다. 실제 예시는 `works.json`의 `slopblog`입니다.

| 항목 | 화면에서 |
|---|---|
| `hook` | 첫 화면 작품 카드의 설명 (없으면 `summary`) |
| `outcomes` | 작품 상세 위쪽의 핵심 지표 |
| `architecture` | "문제와 결과" 표, 프로젝트 구조, 배제한 대안. `after`에 적은 제목의 항목 바로 뒤에 나옵니다 |
| `workflow`, `timeline` | 접어 둔 작업 프로세스와 개발 타임라인 |
| `portfolioId` | 작품 상세 위쪽의 슬라이드와 상세 문서 단추. 값은 `data/projects/`의 파일 이름 |

첫 화면 지표는 `content/site.json`의 `metrics`입니다. 비우면 그 칸이 사라집니다.

이력(`about.history`)의 `detail`은 한 문장이나 여러 줄의 목록으로 적습니다. 항목에 `projects`를 적으면 그 아래에 참여작이 하나씩 나옵니다. `image`는 선택입니다. `src`와 `caption`이 모두 있으면 그림이 5:3 비율로 카드 배경에 깔리고 아래쪽이 어두워지며, 없으면 글만 나옵니다. 남의 저작물이면 출처와 직접 만든 화면이 아니라는 말을 `caption`에 적습니다. `position`은 그림에서 보여 줄 자리입니다.

```json
{
  "name": "붉은사막 (2026년 출시)",
  "text": "한 일",
  "image": {
    "src": "assets/images/crimson-desert-fankit.webp",
    "alt": "그림 설명",
    "position": "50% 30%",
    "caption": "참고 이미지: 붉은사막 공식 팬 키트 이미지 (© Pearl Abyss Corp.). 제가 만든 이미지가 아닙니다. 본 콘텐츠는 펄어비스의 공식 자료가 아니며, 본 콘텐츠에는 펄어비스가 권리를 보유하고 있는 상표 또는 저작물이 포함되어 있습니다."
  }
}
```

첫 화면 큰 그림은 `content/site.json`의 `hero`입니다. `image`에 그림을 적으면 그림이 넓은 화면에서 글 뒤에 깔리고, `model`에 GLB를 적으면 돌려 보는 3D 뷰어가 나옵니다. 글이 왼쪽에 놓이니 `image`는 왼쪽이 한적한 21:9 그림이 알맞습니다. `phoneImage`는 휴대폰에서 대신 보여 줄 4:5 그림입니다. `link`는 그림 위 단추입니다. `about`의 문단은 `{ "lead": "굵은 첫 줄", "text": "설명" }`으로 적습니다.

## 3D 모델

Blender에서는 **File > Export > glTF 2.0**에서 형식을 **glTF Binary (.glb)**로 고릅니다. Meshopt 압축은 읽을 수 있고 Draco 압축은 읽지 못합니다. 휴대폰에서도 보도록 모델 하나를 10MB 아래로 두는 편이 좋습니다.

뷰어는 완성, 클레이, 와이어, 노멀 보기를 제공하고 삼각형 수를 모델에서 직접 셉니다.

## 내 컴퓨터에서 보기

```sh
python -m http.server 8000
```

<http://localhost:8000>을 엽니다. `index.html`을 더블클릭하면 콘텐츠를 불러오지 못합니다.

## 포트폴리오 문서 세 페이지

| 페이지 | 주소 |
|---|---|
| 포트폴리오 페이지 (A4 제출용 PDF) | `portfolio.html` |
| 슬라이드 (면접용, PDF와 PPTX 저장) | `project.html?p=slopblog` |
| 프로젝트 상세 문서 | `doc.html?p=slopblog` |

| 바꿀 것 | 파일 |
|---|---|
| 프로젝트 설명 글 | `src/slopblog/프로젝트문서.md` |
| 이름, 한 줄 소개, 기술 스택 | `data/portfolio.json` |
| 포트폴리오 페이지 요약, 슬라이드 구성 | `data/projects/slopblog.json` |
| 세 페이지의 색 | `theme/theme.css` |
| 버튼과 절 이름 | `theme/strings.tsv`의 "내 문구" 칸 |

`data/projects/<이름>.json`에서 읽기 쉽게 다듬는 항목입니다.

| 항목 | 화면에서 |
|---|---|
| `brief` | 상세 문서 맨 위의 목표, 한 일, 결과 세 줄 |
| `deck.chapterCovers` | `false`면 장 표지 슬라이드를 만들지 않습니다 |
| 슬라이드의 `stats` | 전후 수치를 큰 글자로 보여 줍니다 |
| `highlights[].image.before` | 전후 그림을 나란히 보여 줍니다 |

글자 크기 기준은 A4 PDF 본문 10.5pt 이상, 보조 글 9pt 이상, 슬라이드 본문 16pt, 표 14pt 이상, 휴대폰 14px 이상입니다. 슬라이드 제목은 주제가 아니라 결론으로 적습니다.

### A/B 비교 슬라이더

프로젝트 문서(`src/<프로젝트>/*.md`)에서 한 문단에 그림 둘을 붙여 쓰고, 첫 그림의 alt를 `A:`, 둘째를 `B:`로 시작하면 두 그림을 겹쳐 가운데 줄을 좌우로 밀어 보는 비교 그림이 됩니다. 두 그림은 같은 크기여야 합니다. 마크다운 원문으로는 그림 둘로 읽힙니다.

```md
![A: 노을 창빛 끔](images/slopblog-sun-off.webp)![B: 노을 창빛 켬](images/slopblog-sun-on.webp)
```

SlopBlog 장면 그림은 SlopBlog 저장소의 `npm run shot -- --set <값>=<값>`으로 같은 카메라·시각에서 값만 바꿔 찍은 것입니다 (`windowSun.intensity=0`, `curtain.weave=0`).

표와 주소의 `slopblog` 자리에 `desktopsimulation`을 넣으면 DesktopSimulation 문서입니다. 새 프로젝트는 `src/`와 `data/projects/`에 파일을 만들고 `data/portfolio.json`의 `projects`에 이름을 더합니다.

프로젝트 문서의 제목이나 표 머리를 바꾸면 `data/projects/slopblog.json`의 `sectionPath`와 `fp`도 같이 바꿔야 슬라이드가 그 부분을 찾습니다.

화면 코드(`portfolio.html`, `project.html`, `doc.html`, `assets/` 바로 아래의 js와 css)는 김재훈(KooHoo) 님의 portfolio-template에서 가져왔습니다. 템플릿의 `index.html`은 첫 화면과 겹치지 않게 `portfolio.html`로 옮겼습니다. 템플릿의 `/portfolio-update` 명령은 `index.html`을 바꾸므로 이 저장소에서는 쓰지 않습니다.

## 외부 라이브러리

`assets/js/vendor/three.bundle.js`는 [three.js](https://threejs.org/) 0.187.0(MIT)에서 뷰어에 필요한 부분만 묶은 파일입니다.
