<div align="center">

[English](README.md) · [日本語](README-ja.md) · **한국어** · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code, Cursor 등 모든 AI 에이전트가 Figma 디자인을 읽고 편집하게 하세요.

**Figma 디자인으로 앱을 만들고 계신가요? 에이전트가 직접 파일을 읽고 함께 편집하게 해보세요.**

[![npm version](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![MCP tools](https://img.shields.io/badge/MCP-66_tools-5c4ee5?style=flat-square)](#️-사용-가능한-도구)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![skills.sh](https://skills.sh/b/mishafyi/openfigma-mcp?style=flat-square)](https://skills.sh/mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-빠른-시작)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[빠른 시작](#-빠른-시작) · [새로운 기능](#-새로운-기능) · [설치](#-설치) · [사용 예시](#-사용-예시) · [도구](#️-사용-가능한-도구) · [아키텍처](#️-아키텍처) · [개발](#-개발)

<code>npx -y @mishafyi/openfigma-mcp</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP: Figma 파일 읽기 및 편집, 중계 서버 없는 파일별 세션, 내장 디자인 시스템 가이드" width="1200" />

</div>

---

에이전트에게 프레임을 보고 화면을 코딩하거나, 페이지의 컴포넌트를 나열하거나, 프레임의 텍스트를 바꾸도록 요청하면 에이전트가 직접 Figma 파일을 읽고, Figma 데스크톱 앱의 플러그인을 통해 함께 편집합니다. Figma 및 FigJam 파일의 레이어, 컴포넌트와 속성, 스타일과 변수, 텍스트, 오토 레이아웃, 주석(annotations), 프로토타입 리액션, 이미지 내보내기를 다룰 수 있습니다.

OpenFigma MCP는 [sonnylazuardi](https://github.com/sonnylazuardi)의 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp)를 포크한 프로젝트로, 별도의 중계 서버(relay)를 실행할 필요가 없으며 파일별 세션을 지원하고 22개의 추가 도구와 디자인 시스템 가이드를 제공합니다.

## 🚀 빠른 시작

### Claude Code

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

다른 클라이언트: [설치](#-설치).

### Figma

```bash
npx -y @mishafyi/openfigma-mcp plugin
```

플러그인이 홈 폴더의 `OpenFigma plugin`에 저장됩니다. 다시 실행하면 업데이트됩니다.

1. Figma 데스크톱 앱에서 파일을 연 다음 **Plugins → Development → Import plugin from manifest…**에서 그 폴더의 `manifest.json`을 선택합니다.
2. **Plugins → Development → OpenFigma MCP**를 실행합니다. 플러그인 창에 연결된 세션 목록이 표시됩니다.

Figma는 사용자가 직접 실행할 때만 플러그인을 시작하므로, 파일을 다시 연 후에는 플러그인을 다시 실행해 주세요.

### Cursor · VS Code

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

### 에이전트에게 요청하기

```text
List the components on the Buttons page of https://www.figma.com/design/…
```

플러그인을 실행한 파일의 링크를 붙여넣으세요. 파일 이름으로도 됩니다.

## 🆕 새로운 기능

OpenFigma MCP는 Talk to Figma MCP의 기존 44개 도구를 모두 유지하면서 세션이 Figma에 연결되는 방식을 개선했고, 22개의 도구와 디자인 시스템 가이드를 추가했으며, 명령 시간 초과, 아무런 메시지 없는 실패, 실패 후 불필요한 레이어가 남는 버그들을 수정했습니다.

### 🔌 중계 서버 없이 파일별 세션 연결

Talk to Figma MCP는 수동으로 WebSocket 중계 서버를 실행하고(`bun socket`) 플러그인에서 채널 이름을 복사해 세션에 붙여넣어야 합니다. 반면 OpenFigma에서는 각 MCP 서버가 3155부터 3164까지의 포트 중 비어 있는 첫 번째 포트에서 직접 플러그인 연결을 대기하며, 플러그인이 스스로 모든 세션에 연결합니다. 세션은 `join_channel`과 파일 링크를 사용해 작업할 파일을 선택합니다. 명령은 해당 파일로만 전달되고 응답도 해당 세션으로만 돌아오므로, 여러 세션이 동시에 각기 다른 파일에서 작업할 수 있습니다.

나중에 시작된 세션은 이미 연결된 서버를 통해 발견됩니다. 연결된 서버가 현재 실행 중인 서버들의 포트 목록을 알려주므로, 플러그인이 빈 포트를 계속 시도하지 않아 Figma 콘솔에 연결 실패 오류가 쌓이지 않습니다.

### 🎨 디자인 시스템 인식

- 노드 정보는 레이어의 구성 요소를 상세히 알려줍니다: 인스턴스의 메인 컴포넌트, 컴포넌트 세트, 속성값, 설명 및 문서 링크, 스타일 이름, 범위별 텍스트 스타일, 이름별 바인딩된 변수, Figma 기본값을 제외한 오토 레이아웃, 그리고 오토 레이아웃이 없는 프레임에 대해 Figma가 추론한 오토 레이아웃까지 포함합니다.
- `get_components_by_page`는 각 페이지의 컴포넌트 세트와 개별 컴포넌트를 설명 및 문서 링크와 함께 나열하며, `set_documentation_links`는 링크를 일괄적으로 설정하거나 지웁니다.
- `kits/` 디렉터리에는 디자인 시스템 키트별 가이드가 들어 있으며, 서버 지침(instructions)이 모든 세션에 이를 안내합니다. `kits/ios-ipados-27.md`는 Apple의 iOS 및 iPadOS 27 키트를 SwiftUI로 변환하는 방법을 설명하며, 각 키트 요소는 [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP)가 읽을 수 있는 Apple Human Interface Guidelines 페이지로 연결됩니다.

### 🧰 22개의 추가 도구

| 영역 | 도구 |
|------|-------|
| 페이지 | `create_page`, `set_current_page` |
| 도형 및 벡터 | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| 스타일링 | `set_gradient_fill`, `set_effects` (Liquid Glass 포함), `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| 컴포넌트 | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| 내보내기 | `export_node_to_file` |

### 🛠️ 버그 수정 및 개선

- Figma 창이 가려져 있을 때도 긴 명령이 멈추지 않고 완료됩니다. Chromium은 숨겨진 창에서 타이머를 1분에 한 번만 실행하기 때문에, 플러그인은 타이머 대신 메시지 왕복(round trip)을 사용해 일시 중지합니다. 기존에 시간 초과되던 47페이지 분량의 컴포넌트 목록 조회가 214 ms 만에 완료됩니다.
- `get_reactions`, `scan_nodes_by_types`, `delete_multiple_nodes`, `create_connections`의 진행 상황이 세션으로 전달되어 긴 작업이 30초 제한으로 시간 초과되지 않습니다.
- 폰트를 불러올 수 없는 경우 등 Figma 자체 오류 메시지가 도구 오류로 정확히 반환되어 에이전트가 실패 원인을 파악할 수 있습니다.
- 생성 도구가 실패할 경우(예: 폰트를 불러올 수 없어 실패한 빈 텍스트 레이어) 아무런 잔여 레이어도 남기지 않습니다.
- 알파값이 0인 색상이 투명하게 유지됩니다.

## ✨ 주요 기능

- 📄 **디자인 읽기**: 문서, 페이지, 선택 영역 및 모든 노드의 상세 구성 정보
- 🧩 **컴포넌트**: 인스턴스, 배리언트(variants) 및 속성, 인스턴스 간 오버라이드 복사, 문서 링크
- ✏️ **생성**: 프레임, 섹션, 도형, 설치된 모든 폰트의 텍스트, 벡터로 변환되는 SVG, 슬라이스 및 페이지
- 🎨 **스타일**: 단색 및 그라디언트 채우기, 이미지, 선(stroke), 모서리 반경, Liquid Glass를 포함한 이펙트, 로컬 스타일 및 색상 변수
- 📐 **오토 레이아웃**: 방향 및 줄바꿈(wrap), 패딩, 정렬, 크기 조정 및 간격
- 🔤 **텍스트**: 프레임 내 텍스트 나열, 일괄 텍스트 교체 및 스타일 변경(인스턴스 내부 포함)
- 📝 **주석**: Figma 네이티브 주석 일괄 읽기 및 쓰기
- 🔀 **프로토타입**: 리액션을 읽고 커넥터 선으로 그리기
- 🖼️ **내보내기**: PNG, JPG, SVG 또는 PDF로 대화창에 바로 반환하거나 파일로 저장
- 📚 **디자인 시스템 가이드**: 키트별 가이드 제공 및 모든 세션 지침에 명시

## 📦 설치

각 클라이언트는 Node.js 18 이상 환경에서 `npx`를 사용해 npm으로부터 서버를 실행합니다.

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Claude Code의 서버 이름에는 영문자, 숫자, 하이픈, 밑줄만 사용할 수 있으므로 `OpenFigma-MCP`를 사용합니다.

[📖 Claude Code MCP 문서](https://docs.anthropic.com/en/docs/claude-code/mcp)

</details>

<details>
<summary><strong>🖥️ Claude Desktop</strong></summary>

`~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) 또는 `%APPDATA%\Claude\claude_desktop_config.json` (Windows)에 다음을 추가하세요:

```json
{
  "mcpServers": {
    "OpenFigma-MCP": {
      "command": "npx",
      "args": ["-y", "@mishafyi/openfigma-mcp"]
    }
  }
}
```

</details>

<details>
<summary><strong>🖱️ Cursor</strong></summary>

`~/.cursor/mcp.json`에 다음을 추가하세요:

```json
{
  "mcpServers": {
    "OpenFigma-MCP": {
      "command": "npx",
      "args": ["-y", "@mishafyi/openfigma-mcp"]
    }
  }
}
```

[📖 Cursor MCP 문서](https://docs.cursor.com/context/mcp)

</details>

<details>
<summary><strong>🔷 VS Code</strong></summary>

VS Code의 휴대용 설정 형식인 워크스페이스 루트의 `.mcp.json`에 다음을 추가하세요:

```json
{
  "mcpServers": {
    "OpenFigma-MCP": {
      "command": "npx",
      "args": ["-y", "@mishafyi/openfigma-mcp"]
    }
  }
}
```

[📖 VS Code MCP 문서](https://code.visualstudio.com/docs/copilot/chat/mcp-servers)

</details>

<details>
<summary><strong>⚡ Zed</strong></summary>

Zed의 `settings.json`에 다음을 추가하세요:

```json
{
  "context_servers": {
    "OpenFigma-MCP": {
      "command": "npx",
      "args": ["-y", "@mishafyi/openfigma-mcp"],
      "env": {}
    }
  }
}
```

[📖 Zed MCP 문서](https://zed.dev/docs/ai/mcp)

</details>

## 💬 사용 예시

### 📄 읽기
```
"선택한 프레임의 레이아웃, 스타일, 컴포넌트를 설명해 줘"
"각 페이지의 컴포넌트와 문서 링크를 나열해 줘"
"이 파일에서 라이트 모드와 다크 모드에 정의된 색상 변수는 무엇인가요?"
```

### ✏️ 생성 및 편집
```
"수직 오토 레이아웃과 16 px 패딩을 가진 390×844 크기의 Home 프레임을 만들어 줘"
"선택한 프레임 안에 이 SVG 아이콘을 그려 줘"
"카드에 드롭 섀도우와 12 px 모서리 반경을 적용해 줘"
```

### 🧩 컴포넌트
```
"이 페이지의 모든 버튼을 Secondary 배리언트로 변경해 줘"
"선택한 카드의 오버라이드를 다른 카드들에 복사해 줘"
"Toggles 페이지의 각 컴포넌트를 해당 가이드라인 페이지에 연결해 줘"
```

### 🔤 텍스트 및 주석
```
"이 화면의 플레이스홀더 텍스트를 실제 문구로 바꿔 줘"
"이 화면 옆에 있는 번호 매겨진 메모들을 Figma 주석으로 변환해 줘"
```

### 🔀 프로토타입 및 내보내기
```
"이 페이지의 프로토타입 플로우를 커넥터 선으로 그려 줘"
"선택한 프레임을 2x 배율의 PNG로 내보내 줘"
```

## 🛠️ 사용 가능한 도구

### 📄 문서 및 선택 영역

| 도구 | 설명 |
|------|--------------|
| `get_document_info` | 문서의 모든 페이지와 현재 페이지의 최상위 노드를 가져옵니다 |
| `set_current_page` | ID 또는 이름으로 Figma의 현재 페이지를 전환하고 최상위 노드를 가져옵니다 |
| `get_selection` | 선택된 노드들의 ID, 이름, 타입 및 표시 여부를 가져옵니다 |
| `read_my_design` | 선택된 각 노드의 상세 정보를 `get_node_info` 형식으로 가져옵니다 |
| `get_node_info` | 노드와 그 하위 트리를 정제된 Figma REST JSON 형식으로 가져오며 구성 정보를 포함합니다: `component`(인스턴스의 메인 컴포넌트, 컴포넌트 세트, 속성값, 설명 및 문서 링크), `styles`, 범위별 `textStyles`, 이름별 `variables`, Figma 기본값을 제외한 `layout` 및 `inferredLayout`을 포함합니다(숨겨진 레이어는 `visible: false`로 표시됨) |
| `get_nodes_info` | 여러 노드에 대해 `get_node_info`를 수행하며, 찾을 수 없는 ID는 생략합니다 |
| `set_focus` | 노드를 선택하고 뷰포트를 해당 위치로 스크롤합니다 |
| `set_selections` | 여러 노드를 선택하고 뷰포트를 해당 위치로 스크롤합니다 |

### ✏️ 요소 생성

| 도구 | 설명 |
|------|--------------|
| `create_frame` | 프레임을 생성합니다(선택적으로 채우기, 선, 오토 레이아웃 포함) |
| `create_rectangle` | 사각형을 생성합니다 |
| `create_ellipse` | 타원, 원, 링(채우기 없는 선) 또는 호(arc)를 생성합니다 |
| `create_text` | 설치된 모든 폰트(`fontFamily`, `fontStyle`; 미지정 시 Inter)로 텍스트 노드를 생성하며 정렬, 고정 너비, 줄 높이, 자간을 설정합니다 |
| `create_svg` | Figma의 SVG 가져오기처럼 SVG 마크업으로부터 선, 화살표, 패스, 아이콘 등의 벡터 레이어를 생성합니다 |
| `create_section` | 캔버스에서 관련 콘텐츠를 묶는 섹션을 생성합니다 |
| `create_slice` | `export_node_to_file`에 사용할 수 있도록 아래에 있는 영역을 감싸는 내보내기 슬라이스를 생성합니다 |
| `create_page` | 페이지를 생성합니다(Starter 플랜 파일은 최대 3개로 제한됨) |

### 🔤 텍스트

| 도구 | 설명 |
|------|--------------|
| `scan_text_nodes` | 노드 내부의 텍스트 노드들(텍스트, 폰트, 위치, 크기, 레이어 경로)을 검색합니다 |
| `set_text_content` | 텍스트 노드의 내용을 교체합니다 |
| `set_multiple_text_contents` | 여러 텍스트 노드의 내용을 한 번에 5개씩 설정합니다 |
| `set_text_style` | 텍스트 노드의 폰트, 크기, 정렬, 줄 높이, 자간 또는 크기 조정을 변경합니다(인스턴스 내부 포함) |

### 📐 오토 레이아웃 및 간격

| 도구 | 설명 |
|------|--------------|
| `set_layout_mode` | 프레임의 오토 레이아웃 방향(`NONE`, `HORIZONTAL`, `VERTICAL`)과 줄바꿈 여부를 설정합니다 |
| `set_padding` | 오토 레이아웃 프레임의 패딩을 설정합니다 |
| `set_axis_align` | 오토 레이아웃 프레임의 주축 및 교차축 정렬을 설정합니다 |
| `set_layout_sizing` | 오토 레이아웃 프레임의 가로 및 세로 크기 조정 방식(`FIXED`, `HUG`, `FILL`)을 설정합니다 |
| `set_item_spacing` | 오토 레이아웃 프레임의 자식 요소 간 간격과 줄바꿈된 행 간 간격을 설정합니다 |

### 🎨 스타일링

| 도구 | 설명 |
|------|--------------|
| `set_fill_color` | 노드의 채우기를 단일 단색(RGBA, 0–1)으로 교체합니다 |
| `set_stroke_color` | 노드의 선을 단일 단색으로 교체하고 두께를 설정합니다(미지정 시 1) |
| `set_gradient_fill` | 노드의 채우기를 선형, 방사형, 각도형 또는 다이아몬드 그라디언트로 교체합니다 |
| `set_image_fill` | 파일 경로, URL 또는 base64 데이터(`FILL`, `FIT`, `CROP` 또는 `TILE`)의 이미지로 노드를 채웁니다 |
| `set_corner_radius` | 노드의 모든 모서리 또는 선택한 모서리의 반경을 설정합니다 |
| `set_effects` | 노드의 이펙트를 드롭/이너 섀도우, 레이어/배경 블러 또는 Liquid Glass로 교체합니다 |
| `set_node_properties` | 노드의 불투명도, 표시 여부, 회전, 블렌드 모드, 클리핑, 잠금, 선 정렬, 점선(dashes) 또는 모서리 스무딩을 설정합니다 |

### 🗂️ 레이아웃 및 정돈

| 도구 | 설명 |
|------|--------------|
| `move_node` | 부모 요소를 기준으로 노드의 위치를 설정합니다 |
| `resize_node` | 노드의 크기를 조정합니다 |
| `set_parent` | 노드를 다른 부모 요소(섹션, 프레임 또는 그룹)로 이동하며, `x`와 `y`가 주어지지 않으면 캔버스 상의 위치를 유지합니다 |
| `clone_node` | 동일한 부모 안에 노드를 복제하여 형제 요소들 위에 배치합니다 |
| `rename_node` | 노드의 이름을 변경합니다 |
| `group_nodes` / `ungroup_node` | 노드들을 그룹화하거나, 자식 요소를 유지한 채 그룹 또는 프레임을 해제합니다 |
| `boolean_operation` | 합집합(union), 차집합(subtract), 교집합(intersect), 배타적 합집합(exclude)으로 도형을 결합합니다 |
| `delete_node` / `delete_multiple_nodes` | 하나 또는 여러 개의 노드를 삭제합니다 |

### 🧩 컴포넌트, 스타일 및 변수

| 도구 | 설명 |
|------|--------------|
| `get_components_by_page` | 각 페이지의 컴포넌트 세트와 세트 외부의 컴포넌트를 설명 및 문서 링크와 함께 가져옵니다(배리언트는 자체 설명이나 링크가 있는 경우에만 포함) |
| `get_local_components` | 모든 로컬 컴포넌트의 ID, 이름, 키를 가져옵니다 |
| `set_documentation_links` | 컴포넌트, 컴포넌트 세트, 배리언트 및 스타일의 문서 링크를 일괄 설정하거나 지우며 항목별 결과를 반환합니다 |
| `create_component_instance` | ID로 로컬 컴포넌트의 인스턴스를 생성하거나, 키로 퍼블리시된 컴포넌트의 인스턴스를 생성합니다 |
| `get_instance_properties` / `set_instance_properties` | 인스턴스의 배리언트와 불리언, 텍스트, 인스턴스 스왑 속성을 허용되는 모든 값과 함께 조회하거나 설정합니다 |
| `get_instance_overrides` | 인스턴스의 오버라이드를 가져옵니다 |
| `set_instance_overrides` | 원본 인스턴스의 오버라이드를 대상 인스턴스들에 복사하며, 각 대상을 원본의 메인 컴포넌트로 전환합니다 |
| `detach_instance` | 인스턴스(및 상위 인스턴스)를 분리하여 일반 프레임으로 만듭니다 |
| `create_component_from_node` | 노드를 컴포넌트로 변환합니다 |
| `get_styles` | 문서의 로컬 색상, 텍스트, 이펙트 및 그리드 스타일을 가져옵니다 |
| `apply_style` | 로컬 채우기, 선, 텍스트 또는 이펙트 스타일을 적용합니다 |
| `get_variables` | 컬렉션별 로컬 변수와 각 모드에서의 값을 가져옵니다 |
| `bind_color_variable` | 채우기 또는 선 색상을 ID나 이름으로 로컬 색상 변수에 바인딩합니다 |

### 📝 주석

| 도구 | 설명 |
|------|--------------|
| `get_annotations` | 노드와 그 하위 요소들의 주석을 가져옵니다 |
| `set_annotation` | 노드의 주석을 Markdown 형식으로 설정하며 기존 주석을 대체합니다 |
| `set_multiple_annotations` | 여러 노드에 주석을 설정하며 각 노드의 기존 주석을 대체합니다 |
| `scan_nodes_by_types` | 지정한 타입에 해당하는 하위 노드들을 바운딩 박스와 함께 검색합니다 |

### 🔀 프로토타이핑 및 연결

| 도구 | 설명 |
|------|--------------|
| `get_reactions` | 노드들의 프로토타입 리액션(인터랙션)을 가져옵니다 |
| `set_default_connector` | `create_connections`가 복사할 기본 커넥터를 선택합니다 |
| `create_connections` | 기본 커넥터의 복사본으로 노드 쌍을 연결하며 선택적으로 텍스트를 추가합니다 |

### 🖼️ 내보내기

| 도구 | 설명 |
|------|--------------|
| `export_node_as_image` | 노드를 이미지(PNG, JPG, SVG 또는 PDF)로 내보내고 대화창에 반환합니다 |
| `export_node_to_file` | 대화창에 이미지를 포함하지 않고 노드나 슬라이스를 디스크의 파일로 내보냅니다 |

### 🔌 연결

| 도구 | 설명 |
|------|--------------|
| `join_channel` | 파일 링크나 이름으로 작업할 파일을 선택하고 플러그인이 연결될 때까지 최대 10초 동안 대기합니다 |

### 💡 프롬프트

| 프롬프트 | 에이전트 가이드 내용 |
|--------|--------------------------|
| `design_strategy` | Figma 디자인 작업 전반 |
| `read_design_strategy` | Figma 디자인 읽기 |
| `text_replacement_strategy` | 디자인 전반의 텍스트 교체 |
| `annotation_conversion_strategy` | 레이어로 그려진 메모를 Figma 네이티브 주석으로 변환 |
| `swap_overrides_instances` | 인스턴스 간 오버라이드 복사 |
| `reaction_to_connector_strategy` | `get_reactions`와 `create_connections`를 사용해 프로토타입 리액션을 커넥터 선으로 그리기 |

## 🏗️ 아키텍처

```
Agent session ←(stdio)→ MCP server, first free port from 3155–3164 ←(WebSocket)→ Figma plugin, one per open file
```

```
OpenFigma-MCP/
├── src/
│   ├── server/server.ts            # MCP server: tools, prompts and the plugin connections
│   ├── plugin/                     # Figma plugin
│   │   ├── manifest.json           # The ports it may reach, one by one
│   │   ├── code.js                 # Runs the commands in the file
│   │   └── ui.html                 # The plugin's window, built from plugin-ui/
│   └── plugin-ui/                  # The window: connects to the sessions and passes commands and answers
├── kits/                           # A guide per design-system kit
└── scripts/
    ├── check-sessions.ts           # Two servers side by side against a fake plugin
    └── check-design-system.ts      # The design-system tools against a copy of Apple's iOS and iPadOS 27 kit
```

### 🔌 세션이 Figma에 연결되는 방식

- 에이전트 세션마다 하나씩 실행되는 각 MCP 서버는 3155부터 3164까지의 포트 중 비어 있는 첫 번째 포트에서 대기합니다.
- 플러그인은 응답하는 모든 서버에 연결하여 파일 URL의 `/design/` 뒤에 있는 ID인 파일 키를 알려줍니다. 나중에 시작되는 세션을 찾기 위해 연결된 서버에 2초마다 어떤 포트에 서버가 열려 있는지 질의합니다.
- `join_channel`이 작업할 파일을 선택합니다. 세션의 명령은 해당 파일의 플러그인으로만 전달되며 응답도 해당 세션으로만 돌아옵니다.
- 명령은 응답을 위해 30초, 각 진행 상황 업데이트 후에는 60초 동안 대기합니다. 시간이 오래 걸리는 명령은 청크 단위로 나누어 작업하고 진행 상황을 보고하므로 Figma 창의 응답성이 유지됩니다.

### 📊 사용 통계 (Usage analytics)

플러그인은 Measurement Protocol을 통해 프로젝트의 Google Analytics 4 속성으로 익명 사용 이벤트를 전송합니다: 플러그인을 열 때 `plugin_open`, 세션에 연결할 때 `channel_join`, 그리고 각 명령 실행 시 명령 이름, 성공 여부, 소요 시간 및 오류 메시지를 담은 `command_executed`를 보냅니다. 파일 내용은 절대 전송되지 않습니다. Measurement ID와 API 시크릿은 `src/plugin-ui/analytics.ts` 상단에 있으며, 이 시크릿으로는 이벤트를 전송할 수만 있을 뿐 속성을 읽거나 변경할 수는 없습니다.

MCP 서버도 같은 속성으로 자체 이벤트를 보냅니다. 시작할 때 `server_start`를, 호출마다 `tool_call`을 보내며, `tool_call`에는 도구 이름, 성공 여부, 걸린 시간, 응답 크기, 예외로 실패한 경우 오류의 클래스(메시지는 보내지 않음)가 담깁니다. 모든 이벤트에는 서버 버전, MCP 클라이언트의 이름과 버전, OS, CPU 아키텍처, Node.js 버전이 함께 갑니다. `~/.config/openfigma-mcp/install-id`(`$XDG_CONFIG_HOME`이 있으면 그 아래)에 저장하는 무작위 설치 ID로 다시 쓰는 설치를 구분합니다. 호출 인수와 응답은 보내지 않으며, Google Analytics는 IP 주소를 기록하지 않습니다. 서버 이벤트를 끄려면 서버 환경(MCP 설정의 `env`)에 `DO_NOT_TRACK=1` 또는 `OPENFIGMA_MCP_TELEMETRY=0`을 설정하세요. Google의 데이터 사용 방식: [google.com/policies/privacy/partners](https://www.google.com/policies/privacy/partners/)

## 🧪 개발

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git
cd OpenFigma-MCP
bun install
bunx tsc --noEmit && bunx tsc -p src/plugin-ui            # types
bun run build                                             # tsup into dist/, what npm ships
bun run build:plugin                                      # the plugin's window, src/plugin/ui.html

# Run your clone in Claude Code in place of the npm package
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"

bun scripts/check-sessions.ts                             # two sessions against a fake plugin
bun scripts/check-design-system.ts <file link> [check …]   # the design-system tools in a real file
```

`check-design-system.ts`를 실행하려면 Apple의 iOS 및 iPadOS 27 키트 사본에서 플러그인이 실행 중이어야 합니다. 이 스크립트는 임시 프레임에서 작업하며 변경한 모든 링크를 원래대로 되돌려 놓습니다.

Figma는 `src/plugin/code.js`를 있는 그대로, `ui.html`은 `bun run build:plugin`이 `src/plugin-ui/`에서 빌드한 결과를 실행하며, 플러그인이 실행 중일 때 두 파일 중 하나가 저장되면 플러그인을 다시 불러옵니다. 서버를 수정한 후에는 MCP 클라이언트에서 다시 연결하세요(Claude Code의 경우 `/mcp`).

## 🙏 크레딧

OpenFigma MCP는 [Grab](https://github.com/grab)에서 배포하고 [sonnylazuardi](https://github.com/sonnylazuardi)가 개발한 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp)의 플러그인, 도구, 프롬프트를 기반으로 만들어졌습니다. 일괄 텍스트 교체([데모](https://www.youtube.com/watch?v=j05gGT3xfCs)) 및 인스턴스 오버라이드 전파([데모](https://youtu.be/uvuT8LByroI)) 기능은 [dusskapark](https://github.com/dusskapark)이 기여했습니다.

## 🤝 기여하기

기여는 언제나 환영합니다:

1. 저장소를 **Fork**합니다
2. 기능 브랜치를 **생성**합니다: `git checkout -b feature/amazing-feature`
3. 변경 사항을 **커밋**합니다: `git commit -m 'Add amazing feature'`
4. 브랜치에 **푸시**합니다: `git push origin feature/amazing-feature`
5. Pull Request를 **엽니다**

## 📄 라이선스

원본 프로젝트와 동일한 MIT 라이선스를 따릅니다. 자세한 내용은 [LICENSE](LICENSE)를 참조하세요.

## ⚠️ 면책 조항

이 프로젝트는 Figma, Inc.와 제휴하거나 승인받은 프로젝트가 아닙니다.
