<div align="center">

[English](README.md) · [日本語](README-ja.md) · **한국어** · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code, Cursor 또는 모든 AI 에이전트가 Figma 디자인을 읽고 편집할 수 있게 해줍니다.

**Figma 디자인을 바탕으로 앱을 만들고 계신가요? 에이전트가 파일을 직접 읽고 함께 편집하게 하세요.**

[![npm version](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![MCP tools](https://img.shields.io/badge/MCP-68_tools-5c4ee5?style=flat-square)](#️-사용-가능한-도구)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-0d1117?style=flat-square)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mishafyi/openfigma-mcp)
[![skills.sh](https://skills.sh/b/mishafyi/openfigma-mcp?style=flat-square)](https://skills.sh/mishafyi/openfigma-mcp)
[![Glama](https://img.shields.io/badge/Glama-listed-0d1117?style=flat-square)](https://glama.ai/mcp/servers/mishafyi/OpenFigma-MCP)
[![Figma plugin](https://img.shields.io/badge/Figma-desktop_plugin-a259ff?style=flat-square&logo=figma&logoColor=white)](#-빠른-시작)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

[빠른 시작](#-빠른-시작) · [새로운 기능](#-새로운-기능) · [설치](#-설치) · [사용 예시](#-사용-예시) · [도구](#️-사용-가능한-도구) · [아키텍처](#️-아키텍처) · [개발](#-개발)

<code>npx -y @mishafyi/openfigma-mcp</code>

<br />

<img src="assets/banner.png" alt="OpenFigma MCP: 릴레이 없이 파일당 하나의 세션으로 Figma 파일을 읽고 편집하며, 디자인 시스템 가이드가 내장되어 있습니다" width="1200" />

</div>

---

에이전트에게 프레임으로 화면을 코딩하거나, 페이지의 컴포넌트 목록을 정리하거나, 프레임 안의 텍스트를 교체해 달라고 요청해 보세요. Figma 데스크톱 앱의 플러그인을 통해 에이전트가 Figma 파일을 직접 읽고 함께 편집합니다. Figma와 FigJam 파일 모두에서 작동하며 레이어, 컴포넌트와 속성, 스타일과 변수, 텍스트, 오토 레이아웃, 주석, 프로토타입 리액션, 이미지 내보내기를 지원합니다.

OpenFigma MCP는 [sonnylazuardi](https://github.com/sonnylazuardi)의 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp)를 포크한 프로젝트로, 별도 릴레이 실행이 필요 없고, 파일당 하나의 세션을 지원하며, 24개의 추가 도구와 디자인 시스템 가이드를 제공합니다.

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

이 명령은 홈 폴더의 `OpenFigma plugin`에 플러그인을 저장합니다. 플러그인을 업데이트하려면 다시 실행하세요.

1. Figma 데스크톱 앱에서 파일을 연 다음 **Plugins → Development → Import plugin from manifest…**를 선택하고 해당 폴더의 `manifest.json`을 고릅니다.
2. **Plugins → Development → OpenFigma MCP**를 실행합니다. 플러그인 창에 연결된 세션 목록이 표시됩니다.

Figma는 사용자가 직접 실행할 때만 플러그인을 시작하므로, 파일을 다시 열면 플러그인을 다시 실행해야 합니다. Mac에서는 에이전트가 실행 중인 앱에 Figma 메뉴를 클릭할 수 있는 권한(시스템 설정 › 개인정보 보호 및 보안 › 손쉬운 사용)을 허용하면 에이전트가 `open_file`로 직접 플러그인을 실행할 수 있습니다.

### Cursor · VS Code

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

### 에이전트에게 요청하기

```text
List the components on the Buttons page of https://www.figma.com/design/…
```

플러그인이 실행 중인 파일의 링크를 붙여 넣으세요. 파일 이름도 사용할 수 있습니다.

## 🆕 새로운 기능

OpenFigma MCP는 Talk to Figma MCP의 44개 도구를 모두 유지하면서 세션이 Figma에 연결되는 방식을 개선하고, 24개의 도구와 디자인 시스템 가이드를 추가했으며, 타임아웃이 발생하거나 아무런 메시지 없이 실패하거나 레이어를 남기던 명령의 버그를 수정했습니다.

### 🔌 릴레이 없이, 파일당 하나의 세션

Talk to Figma MCP는 WebSocket 릴레이를 수동으로 실행(`bun socket`)하고 플러그인에서 채널 이름을 복사해 세션에 붙여 넣어야 했습니다. OpenFigma에서는 각 MCP 서버가 3155부터 3164 사이의 첫 번째 빈 포트에서 플러그인 연결을 직접 대기하며, 플러그인이 모든 세션에 자동으로 연결합니다. 세션은 `join_channel`과 파일 링크로 작업할 파일을 선택합니다. 명령은 해당 파일로만 전달되고 응답은 해당 세션으로만 돌아오므로, 여러 세션이 여러 파일에서 동시에 작업할 수 있습니다.

나중에 시작된 세션은 이미 연결된 세션을 통해 서버가 실행 중인 포트 목록을 받아 찾아내므로, 플러그인이 빈 포트에 계속 연결을 시도하지 않으며 Figma 콘솔에 연결 실패 로그가 쌓이지 않습니다.

### 🎨 디자인 시스템 인식

- 노드 정보에 레이어의 구성 요소가 상세히 담깁니다. 인스턴스의 메인 컴포넌트, 컴포넌트 셋, 속성 값, 설명 및 문서 링크, 스타일 이름, 범위별 텍스트 스타일, 바인딩된 변수 이름, Figma 기본값을 제외한 오토 레이아웃, 그리고 오토 레이아웃이 없는 프레임에 대한 Figma의 추론 오토 레이아웃을 제공합니다.
- `get_components_by_page`는 각 페이지의 컴포넌트 셋과 개별 컴포넌트를 설명 및 문서 링크와 함께 나열하고, `set_documentation_links`는 문서 링크를 일괄 설정하거나 지웁니다.
- `kits/`에는 디자인 시스템 키트별 가이드가 들어 있으며, 서버 지침이 모든 세션에 이를 안내합니다. `kits/ios-ipados-27.md`는 Apple의 iOS 및 iPadOS 27 키트가 SwiftUI로 어떻게 대응되는지 설명하며, 각 키트 요소는 [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP)로 읽을 수 있는 Apple의 Human Interface Guidelines 페이지로 연결됩니다.

### 🧰 24개의 추가 도구

| 영역 | 도구 |
|------|-------|
| 페이지 | `create_page`, `set_current_page` |
| 도형 및 벡터 | `create_ellipse`, `create_svg`, `create_slice`, `boolean_operation`, `group_nodes`, `ungroup_node` |
| 스타일링 | `set_gradient_fill`, `set_effects` (Liquid Glass 포함), `set_node_properties`, `set_text_style`, `apply_style`, `bind_color_variable`, `get_variables` |
| 컴포넌트 | `get_components_by_page`, `set_documentation_links`, `get_instance_properties`, `set_instance_properties`, `detach_instance`, `create_component_from_node` |
| 내보내기 | `export_node_to_file` |
| 전체 화면 | `run_script` |
| 연결 | `open_file` (macOS) |

### 🛠️ 버그 수정

- Figma가 가려져 있어도 긴 명령이 정상 완료됩니다. Chromium이 숨겨진 창에서 1분에 한 번만 실행하는 타이머 대신 메시지 왕복으로 일시 정지하도록 변경했습니다. 이전에 타임아웃되던 47페이지 분량의 컴포넌트 조회가 214 ms 만에 끝납니다.
- `get_reactions`, `scan_nodes_by_types`, `delete_multiple_nodes`, `create_connections`의 진행 상황이 세션에 전달되므로, 오래 걸리는 작업이 30초 만에 타임아웃되지 않습니다.
- 불러올 수 없는 폰트 같은 오류가 Figma 자체 메시지와 도구 오류로 반환되어, 에이전트가 무엇이 실패했는지 정확히 알 수 있습니다.
- 생성 도구가 실패할 때 폰트를 불러오지 못해 빈 텍스트 레이어가 남는 등 불필요한 잔여물이 남지 않습니다.
- 알파 값이 0인 색상이 투명하게 유지됩니다.

## ✨ 주요 기능

- 📄 **디자인 읽기**: 문서, 페이지, 선택 항목 및 모든 노드의 구성 정보
- 🧩 **컴포넌트**: 인스턴스, 배리언트와 속성, 인스턴스 간 오버라이드 복사, 문서 링크
- ✏️ **생성**: 프레임, 섹션, 도형, 설치된 모든 폰트의 텍스트, 벡터로 변환된 SVG, 슬라이스 및 페이지
- 🎨 **스타일**: 단색 및 그라데이션 채우기, 이미지, 선, 모서리 반경, Liquid Glass를 포함한 효과, 로컬 스타일 및 색상 변수
- 📐 **오토 레이아웃**: 방향 및 줄바꿈, 패딩, 정렬, 크기 조정 및 간격
- 🔤 **텍스트**: 프레임 내 텍스트 조회, 일괄 교체 및 스타일 변경(인스턴스 내부 포함)
- 📝 **주석**: Figma 기본 주석 읽기 및 일괄 작성
- 🔀 **프로토타입**: 리액션 읽기 및 커넥터 선으로 그리기
- 🖼️ **내보내기**: PNG, JPG, SVG 또는 PDF로 대화창이나 파일로 내보내기
- 📚 **디자인 시스템 가이드**: 키트별 가이드 제공 및 모든 세션 지침에 자동 안내

## 📦 설치

각 클라이언트는 Node.js 18 이상에서 `npx`를 사용해 npm의 서버를 실행합니다.

<details>
<summary><strong>📱 Claude Code</strong></summary>

```bash
claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
```

Claude Code의 서버 이름에는 영문자, 숫자, 하이픈, 밑줄만 허용되므로 `OpenFigma-MCP`를 사용합니다.

[📖 Claude Code MCP 문서](https://docs.anthropic.com/en/docs/claude-code/mcp)

</details>

<details>
<summary><strong>🖥️ Claude Desktop</strong></summary>

`~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) 또는
`%APPDATA%\Claude\claude_desktop_config.json` (Windows)에 추가하세요:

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

`~/.cursor/mcp.json`에 추가하세요:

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

VS Code의 이식 가능한 형식인 워크스페이스 루트의 `.mcp.json`에 추가하세요:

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

Zed의 `settings.json`에 추가하세요:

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

<details>
<summary><strong>⌨️ Codex · OpenCode · Amp · Cline · Pi · Antigravity</strong></summary>

```bash
codex mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
opencode mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
amp mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
cline mcp add OpenFigma-MCP --yes -- npx -y @mishafyi/openfigma-mcp
pi mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp
agy mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp        # Antigravity
```

</details>

## 💬 사용 예시

### 📄 읽기
```
"선택한 프레임의 레이아웃, 스타일, 컴포넌트를 설명해 줘"
"각 페이지의 컴포넌트 목록을 문서 링크와 함께 정리해 줘"
"이 파일에 정의된 라이트 모드와 다크 모드 색상 변수는 뭐가 있어?"
```

### ✏️ 생성 및 편집
```
"세로 오토 레이아웃과 16 px 패딩이 적용된 390×844 크기의 Home 프레임을 만들어 줘"
"선택한 프레임 안에 이 SVG 아이콘을 그려 줘"
"카드에 드롭 섀도우와 12 px 모서리 반경을 적용해 줘"
```

### 🧩 컴포넌트
```
"이 페이지의 모든 버튼을 Secondary 배리언트로 바꿔 줘"
"선택한 카드의 오버라이드를 다른 카드들에도 복사해 줘"
"Toggles 페이지의 각 컴포넌트를 해당하는 가이드라인 페이지에 연결해 줘"
```

### 🔤 텍스트 및 주석
```
"이 화면의 플레이스홀더 텍스트를 실제 문구로 바꿔 줘"
"이 화면 옆에 있는 번호가 매겨진 메모를 Figma 주석으로 변환해 줘"
```

### 🔀 프로토타입 및 내보내기
```
"이 페이지의 프로토타입 플로우를 커넥터 선으로 그려 줘"
"선택한 프레임을 2x PNG로 내보내 줘"
```

## 🛠️ 사용 가능한 도구

### 📄 문서 및 선택

| 도구 | 기능 |
|------|--------------|
| `get_document_info` | 문서의 모든 페이지와 현재 페이지의 최상위 노드 조회 |
| `set_current_page` | ID 또는 이름으로 Figma 페이지를 전환하고 최상위 노드 조회 |
| `get_selection` | 선택된 노드의 ID, 이름, 타입 및 표시 여부 조회 |
| `read_my_design` | 선택된 각 노드의 상세 정보를 `get_node_info` 형식으로 조회 |
| `get_node_info` | 노드와 하위 트리를 정리된 Figma REST JSON으로 반환하며 구성 요소 포함: `component`(인스턴스의 메인 컴포넌트, 컴포넌트 셋, 속성 값, 설명 및 문서 링크), `styles`, 범위별 `textStyles`, 이름별 `variables`, Figma 기본값을 제외한 `layout` 및 `inferredLayout`; 숨겨진 레이어에는 `visible: false` 표시 |
| `get_nodes_info` | 여러 노드에 대해 `get_node_info` 실행; 찾지 못한 ID는 제외 |
| `set_focus` | 노드를 선택하고 뷰포트를 해당 위치로 스크롤 |
| `set_selections` | 여러 노드를 선택하고 뷰포트를 해당 위치로 스크롤 |

### ✏️ 요소 생성

| 도구 | 기능 |
|------|--------------|
| `create_frame` | 선택적으로 채우기, 선, 오토 레이아웃이 적용된 프레임 생성 |
| `create_rectangle` | 사각형 생성 |
| `create_ellipse` | 타원, 원, 링(채우기 없는 선) 또는 호 생성 |
| `create_text` | 설치된 모든 폰트(`fontFamily`, `fontStyle`; 미지정 시 Inter)로 정렬, 고정 너비, 줄 높이, 자간을 지정한 텍스트 노드 생성 |
| `create_svg` | Figma의 SVG 가져오기와 동일하게 SVG 마크업에서 선, 화살표, 패스, 아이콘 등 벡터 레이어 생성 |
| `create_section` | 캔버스에서 관련 콘텐츠를 묶는 섹션 생성 |
| `create_slice` | `export_node_to_file`용으로 아래 요소를 포함하는 내보내기 영역 생성 |
| `create_page` | 페이지 생성(Starter 플랜 파일은 최대 3개 제한) |

### 🔤 텍스트

| 도구 | 기능 |
|------|--------------|
| `scan_text_nodes` | 노드 내부의 텍스트 노드(텍스트, 폰트, 위치, 크기, 레이어 경로) 조회 |
| `set_text_content` | 텍스트 노드의 텍스트 교체 |
| `set_multiple_text_contents` | 여러 텍스트 노드의 텍스트를 5개씩 나누어 설정 |
| `set_text_style` | 텍스트 노드의 폰트, 크기, 정렬, 줄 높이, 자간 또는 크기 조정 변경(인스턴스 내부 포함) |

### 📐 오토 레이아웃 및 간격

| 도구 | 기능 |
|------|--------------|
| `set_layout_mode` | 프레임의 오토 레이아웃 방향(`NONE`, `HORIZONTAL`, `VERTICAL`) 및 줄바꿈 설정 |
| `set_padding` | 오토 레이아웃 프레임의 패딩 설정 |
| `set_axis_align` | 오토 레이아웃 프레임의 주축 및 교차축 정렬 설정 |
| `set_layout_sizing` | 오토 레이아웃 프레임의 가로 및 세로 크기 조정(`FIXED`, `HUG`, `FILL`) 설정 |
| `set_item_spacing` | 오토 레이아웃 프레임의 자식 간 간격 및 줄바꿈된 행 간 간격 설정 |

### 🎨 스타일링

| 도구 | 기능 |
|------|--------------|
| `set_fill_color` | 노드의 채우기를 하나의 단색(RGBA, 0–1)으로 교체 |
| `set_stroke_color` | 노드의 선을 하나의 단색으로 교체하고 두께 설정(미지정 시 1) |
| `set_gradient_fill` | 노드의 채우기를 선형, 방사형, 각도 또는 다이아몬드 그라데이션으로 교체 |
| `set_image_fill` | 파일 경로, URL 또는 base64 데이터의 이미지로 노드 채우기(`FILL`, `FIT`, `CROP` 또는 `TILE`) |
| `set_corner_radius` | 노드의 모든 모서리 또는 선택한 모서리의 반경 설정 |
| `set_effects` | 노드의 효과를 드롭 섀도우, 이너 섀도우, 레이어 블러, 배경 블러 또는 Liquid Glass로 교체 |
| `set_node_properties` | 노드의 불투명도, 표시 여부, 회전, 블렌드 모드, 클리핑, 잠금, 선 정렬, 대시 또는 모서리 스무딩 설정 |

### 🗂️ 레이아웃 및 정리

| 도구 | 기능 |
|------|--------------|
| `move_node` | 부모 기준 노드의 위치 설정 |
| `resize_node` | 노드 크기 조정 |
| `set_parent` | 노드를 다른 부모(섹션, 프레임 또는 그룹)로 이동; `x`와 `y`를 지정하지 않으면 캔버스 위치 유지 |
| `clone_node` | 노드를 같은 부모 내 형제 요소들 위에 복제 |
| `rename_node` | 노드 이름 변경 |
| `group_nodes` / `ungroup_node` | 노드를 그룹으로 묶거나, 자식을 유지한 채 그룹 또는 프레임 해제 |
| `boolean_operation` | 합집합, 차집합, 교집합 또는 제외 연산으로 도형 결합 |
| `delete_node` / `delete_multiple_nodes` | 단일 노드 또는 여러 노드 삭제 |

### 🧩 컴포넌트, 스타일 및 변수

| 도구 | 기능 |
|------|--------------|
| `get_components_by_page` | 각 페이지의 컴포넌트 셋과 셋 외부의 컴포넌트를 설명 및 문서 링크와 함께 조회; 배리언트는 자체 설명이나 링크가 있을 때만 포함 |
| `get_local_components` | 모든 로컬 컴포넌트의 ID, 이름 및 키 조회 |
| `set_documentation_links` | 컴포넌트, 컴포넌트 셋, 배리언트 및 스타일의 문서 링크를 일괄 설정하거나 지우고 항목별 결과 반환 |
| `create_component_instance` | ID로 로컬 컴포넌트, 또는 키로 게시된 컴포넌트의 인스턴스 생성 |
| `get_instance_properties` / `set_instance_properties` | 인스턴스의 배리언트와 불리언, 텍스트, 인스턴스 스왑 속성을 허용 가능한 모든 값과 함께 조회 및 설정 |
| `get_instance_overrides` | 인스턴스의 오버라이드 조회 |
| `set_instance_overrides` | 원본 인스턴스의 오버라이드를 대상 인스턴스들에 복사하고 각 대상을 원본의 메인 컴포넌트로 전환 |
| `detach_instance` | 인스턴스와 그 상위 인스턴스들을 일반 프레임으로 분리 |
| `create_component_from_node` | 노드를 컴포넌트로 변환 |
| `get_styles` | 문서의 로컬 색상, 텍스트, 효과 및 그리드 스타일 조회 |
| `apply_style` | 로컬 채우기, 선, 텍스트 또는 효과 스타일 적용 |
| `get_variables` | 컬렉션별 로컬 변수와 모든 모드에서의 값 조회 |
| `bind_color_variable` | 채우기 또는 선 색상을 ID 또는 이름으로 로컬 색상 변수에 바인딩 |

### 📝 주석

| 도구 | 기능 |
|------|--------------|
| `get_annotations` | 노드와 하위 요소의 주석 조회 |
| `set_annotation` | 노드에 Markdown 형식의 주석을 설정하고 기존 주석 교체 |
| `set_multiple_annotations` | 여러 노드에 주석 작성; 각 주석은 해당 노드의 기존 주석을 교체 |
| `scan_nodes_by_types` | 노드의 하위 요소 중 지정한 타입의 노드와 바운딩 박스 조회 |

### 🔀 프로토타이핑 및 연결

| 도구 | 기능 |
|------|--------------|
| `get_reactions` | 노드의 프로토타입 리액션(인터랙션) 조회 |
| `set_default_connector` | `create_connections`가 복사할 기본 커넥터 선택 |
| `create_connections` | 기본 커넥터를 복사해 노드 쌍을 연결하며, 각 연결에 선택적 텍스트 추가 가능 |

### 🖼️ 내보내기

| 도구 | 기능 |
|------|--------------|
| `export_node_as_image` | 노드를 PNG, JPG, SVG 또는 PDF로 내보내 대화창에 이미지 반환 |
| `export_node_to_file` | 노드 또는 슬라이스를 디스크의 파일로 내보내 대화창에 이미지를 포함하지 않음 |

### ⚡ 스크립트

| 도구 | 기능 |
|------|--------------|
| `run_script` | 한 번의 호출로 Figma Plugin API 스크립트 실행: 전체 화면 그리기, 최대 50개의 로컬 이미지 배치, 다수 레이어에서 필요한 필드만 읽기 등. 실패 전까지 수행한 작업은 유지됨 |

### 🔌 연결

| 도구 | 기능 |
|------|--------------|
| `join_channel` | 링크 또는 이름으로 작업할 파일을 선택하고 플러그인 연결을 최대 10초간 대기 |
| `open_file` | macOS: Figma 앱에서 파일을 열고 플러그인을 시작한 뒤 해당 파일에서 작업 |

### 💡 프롬프트

| 프롬프트 | 에이전트 안내 내용 |
|--------|--------------------------|
| `design_strategy` | Figma 디자인 작업 전반 |
| `read_design_strategy` | Figma 디자인 읽기 |
| `text_replacement_strategy` | 디자인 전반의 텍스트 교체 |
| `annotation_conversion_strategy` | 레이어로 그려진 주석을 Figma 기본 주석으로 변환 |
| `swap_overrides_instances` | 인스턴스 간 오버라이드 복사 |
| `reaction_to_connector_strategy` | `get_reactions`와 `create_connections`로 프로토타입 리액션을 커넥터 선으로 그리기 |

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

- 에이전트 세션당 하나씩 실행되는 각 MCP 서버는 3155부터 3164 사이의 첫 번째 빈 포트에서 대기합니다.
- 플러그인은 응답하는 모든 서버에 연결해 파일 링크의 끝에 있는 파일 이름을 알립니다. 나중에 시작된 세션을 찾기 위해 2초마다 연결된 서버에 서버가 실행 중인 포트 목록을 묻습니다.
- `join_channel`은 이 이름으로 파일을 선택합니다. 같은 이름의 열린 파일이 두 개일 때는 임의로 추측하지 않습니다. 세션의 명령은 해당 파일의 플러그인으로만 전달되고, 응답 역시 해당 세션으로만 돌아옵니다.
- 명령은 응답을 30초 동안 기다리며, 진행 상황 업데이트를 받을 때마다 60초 더 기다립니다. 긴 명령은 작업을 나누어 진행 상황을 보고하므로 Figma 창이 멈추지 않고 계속 응답합니다.

### 📊 사용량 분석

플러그인은 실행 횟수를 집계합니다. 실행할 때마다 파일이나 작업 내용에 대한 정보 없이 익명의 `plugin_open` 이벤트 1건을 Measurement Protocol을 통해 프로젝트의 Google Analytics 4 속성으로 전송합니다. 플러그인의 **About** 탭에 있는 스위치로 집계를 끌 수 있습니다. Measurement ID와 API 시크릿은 `src/plugin-ui/analytics.ts` 상단에 있으며, 해당 시크릿은 이벤트 전송만 가능하고 속성을 읽거나 수정할 수는 없습니다.

MCP 서버도 같은 속성으로 자체 이벤트를 전송합니다. 클라이언트가 연결되면 `server_start`를 한 번 보내고, 도구를 호출할 때마다 `tool_call`을, 프롬프트를 가져올 때마다 `prompt_get`을 보내며, 도구나 프롬프트의 이름, 성공 여부, 소요 시간, 응답 크기, 그리고 실패 시 오류 메시지 자체가 아닌 "font_missing" 같은 오류 유형을 담습니다. 실패한 호출은 `tool_failed`로 한 번 더 전송됩니다. 각 이벤트에는 서버 버전, MCP 클라이언트 이름 및 버전, OS, CPU 아키텍처, Node.js 버전, 시스템 시간대 및 언어가 포함됩니다. `~/.config/openfigma-mcp/install-id`(`$XDG_CONFIG_HOME`이 설정된 경우 그 하위)에 저장되는 무작위 설치 ID로 재방문 설치를 구분합니다. 호출 인수와 응답 내용은 절대 전송되지 않으며, Google Analytics는 IP 주소를 기록하지 않습니다. 서버의 이벤트 전송을 끄려면 환경 변수(MCP 설정 항목의 `env`)에 `DO_NOT_TRACK=1` 또는 `OPENFIGMA_MCP_TELEMETRY=0`을 설정하세요. Google의 데이터 사용 방식: [google.com/policies/privacy/partners](https://www.google.com/policies/privacy/partners/).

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

`check-design-system.ts`를 실행하려면 Apple의 iOS 및 iPadOS 27 키트 사본에서 플러그인이 실행 중이어야 합니다. 테스트용 임시 프레임에서 작업하며 변경한 모든 링크를 원상 복구합니다.

Figma는 `src/plugin/code.js`를 그대로 실행하고, `ui.html`은 `bun run build:plugin`이 `src/plugin-ui/`에서 빌드한 결과물을 사용하며, 플러그인 실행 중 둘 중 하나가 저장되면 자동으로 다시 불러옵니다. 서버를 수정한 뒤에는 MCP 클라이언트에서 서버를 다시 연결하세요(Claude Code에서는 `/mcp`).

## 🙏 감사의 글

OpenFigma MCP는 [Grab](https://github.com/grab)에서 공개한 [sonnylazuardi](https://github.com/sonnylazuardi)의 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp)의 플러그인, 도구 및 프롬프트를 기반으로 만들어졌습니다. [dusskapark](https://github.com/dusskapark)은 일괄 텍스트 교체([데모](https://www.youtube.com/watch?v=j05gGT3xfCs))와 인스턴스 오버라이드 전파([데모](https://youtu.be/uvuT8LByroI)) 기능을 기여했습니다. 플러그인 창은 Yuan Qing Lim이 Figma 고유 스타일로 제작한 컴포넌트 라이브러리인 [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin)로 구현되었습니다.

## 🤝 기여하기

기여를 환영합니다:

1. 저장소를 **Fork**합니다
2. 기능 브랜치를 **생성**합니다: `git checkout -b feature/amazing-feature`
3. 변경 사항을 **커밋**합니다: `git commit -m 'Add amazing feature'`
4. 브랜치에 **푸시**합니다: `git push origin feature/amazing-feature`
5. **Pull Request**를 엽니다

## 📄 라이선스

원본 프로젝트와 동일한 MIT License입니다. 자세한 내용은 [LICENSE](LICENSE)를 참고하세요.

## ⚠️ 면책 조항

이 프로젝트는 Figma, Inc.와 제휴하거나 공식적으로 승인받은 프로젝트가 아닙니다.
