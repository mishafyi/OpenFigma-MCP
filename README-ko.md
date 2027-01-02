<div align="center">

[English](README.md) · [日本語](README-ja.md) · **한국어** · [简体中文](README-zh-CN.md)

# OpenFigma MCP

### Claude Code, Cursor 등 어떤 AI 에이전트든 월 사용 횟수 제한 없이 Figma 파일을 읽고 편집합니다.

[![npm](https://img.shields.io/npm/v/@mishafyi/openfigma-mcp?style=flat-square&color=cb3837)](https://www.npmjs.com/package/@mishafyi/openfigma-mcp)
[![Node.js](https://img.shields.io/node/v/@mishafyi/openfigma-mcp?style=flat-square&logo=nodedotjs&logoColor=white&label=Node.js&color=339933)](https://nodejs.org/en/download)
[![MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)

<img src="https://raw.githubusercontent.com/mishafyi/OpenFigma-MCP/main/assets/banner.png" alt="에이전트에게 앱 화면 세 개를 부탁하자 OpenFigma MCP가 Figma에 그리는 모습과 플러그인 창" width="1200" />

</div>

Figma 데스크톱 앱용 플러그인과 에이전트용 서버입니다. API 키 없이 Figma 무료 요금제로 충분합니다. Figma의 공식 서버는 [카탈로그에 있는 앱 30개](https://www.figma.com/mcp-catalog/)에서만 쓸 수 있고, 무료 요금제는 [한 달에 20번](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/)까지입니다.

## 빠른 시작

<img src="https://raw.githubusercontent.com/mishafyi/OpenFigma-MCP/main/assets/setup.gif" alt="설정 과정을 담은 20초 영상: 명령 하나를 실행하고, Figma 메뉴에서 플러그인을 시작하고, 에이전트가 앱 화면 세 개를 그리고, 다음에는 버튼 하나로 플러그인을 시작하는 모습" width="800" />

1. **설정합니다.** Figma를 종료한 뒤 실행하세요.

   ```bash
   npx -y @mishafyi/openfigma-mcp setup
   ```

   플러그인을 Figma에, 서버를 코딩 에이전트에 추가합니다.

2. 파일에서 **플러그인을 시작합니다**: Figma 로고를 누르고 **Plugins → Development → OpenFigma MCP**. 다음에 파일을 열면 아무것도 선택하지 않은 상태에서 오른쪽의 **Start OpenFigma MCP**를 누르세요.

3. 파일 링크와 함께 **에이전트에게 부탁합니다.**

   ```text
   https://www.figma.com/design/… 의 컴포넌트로 설정 화면을 그려 줘
   이 페이지의 모든 버튼을 Secondary 변형으로 바꿔 줘
   https://example.com 을 데스크톱과 휴대폰 너비로 이 파일에 그려 줘
   이 파일의 변수를 src/tokens.css에 써 줘
   ```

연결되지 않으면 `npx -y @mishafyi/openfigma-mcp doctor`가 무엇이 빠졌고 어떻게 고치는지 알려 줍니다.

## 에이전트가 할 수 있는 일

- **읽기**: 화면 전체를 몇 KB로. 컴포넌트와 속성, 이름이 있는 스타일과 변수, 오토 레이아웃, 텍스트
- **그리기**: 한 번의 호출로 화면 전체를, 또는 프레임, 도형, 텍스트, SVG, 이미지를 하나씩
- **웹사이트 가져오기**: 공개 페이지도 localhost도 오토 레이아웃이 있는 편집 가능한 레이어로, 너비는 네 가지까지
- **그린 것 확인하기**: 잘리거나 서로 겹친 텍스트 찾기
- **편집**: 채우기, 그라디언트, 효과(Liquid Glass 포함), 오토 레이아웃, 컴포넌트 속성, 텍스트 일괄 변경
- **디자인 시스템 따르기**: 페이지별 컴포넌트와 문서 링크, Apple iOS 27 키트, [Google의 Material 3 키트](https://www.figma.com/community/file/1035203688168086460), [Obra의 shadcn/ui 키트](https://www.figma.com/community/file/1514746685758799870) 가이드
- **변수를 코드로**: CSS, Tailwind 테마, Swift, 디자인 토큰. 모든 모드 포함
- **주석과 내보내기**: Figma 주석, 프로토타입 연결을 나타내는 커넥터 선, PNG, JPG, SVG, PDF
- **여러 파일 동시 작업**: 세션마다 파일 하나

<details>
<summary><b>도구 72개 전체</b></summary>

각 도구의 설명은 서버가 에이전트에 전달합니다.

| 분야 | 도구 |
|---|---|
| 화면 전체 | `run_script`, `import_website`, `check_design` |
| 읽기 | `get_outline`, `get_document_info`, `get_node_info`, `get_nodes_info`, `get_selection`, `read_my_design`, `scan_nodes_by_types`, `set_current_page`, `set_focus`, `set_selections` |
| 그리기 | `create_frame`, `create_section`, `create_page`, `create_rectangle`, `create_ellipse`, `create_text`, `create_svg`, `create_slice` |
| 텍스트 | `scan_text_nodes`, `set_text_content`, `set_multiple_text_contents`, `set_text_style` |
| 오토 레이아웃 | `set_layout_mode`, `set_layout_sizing`, `set_padding`, `set_item_spacing`, `set_axis_align` |
| 스타일 지정 | `set_fill_color`, `set_gradient_fill`, `set_image_fill`, `set_stroke_color`, `set_corner_radius`, `set_effects`, `set_node_properties` |
| 배치 | `move_node`, `resize_node`, `rename_node`, `clone_node`, `set_parent`, `group_nodes`, `ungroup_node`, `boolean_operation`, `delete_node`, `delete_multiple_nodes` |
| 컴포넌트 | `get_components_by_page`, `get_local_components`, `create_component_instance`, `create_component_from_node`, `get_instance_properties`, `set_instance_properties`, `get_instance_overrides`, `set_instance_overrides`, `detach_instance`, `set_documentation_links` |
| 스타일과 변수 | `get_styles`, `apply_style`, `get_variables`, `bind_color_variable`, `export_variables` |
| 주석 | `get_annotations`, `set_annotation`, `set_multiple_annotations` |
| 프로토타입 | `get_reactions`, `set_default_connector`, `create_connections` |
| 내보내기 | `export_node_as_image`, `export_node_to_file` |
| 연결 | `join_channel`, `open_file` |

긴 작업을 안내하는 프롬프트 6개: `design_strategy`, `read_design_strategy`, `text_replacement_strategy`, `annotation_conversion_strategy`, `swap_overrides_instances`, `reaction_to_connector_strategy`

</details>

<details>
<summary><b>직접 설정</b></summary>

`npx -y @mishafyi/openfigma-mcp setup claude-code`처럼 이름을 붙이면 그 에이전트만 설정합니다.

**플러그인**: Figma를 종료한 뒤 `npx -y @mishafyi/openfigma-mcp plugin`을 실행하면 Figma에 추가됩니다. 이후 업데이트는 서버가 자동으로 합니다. Figma가 열려 있으면 홈 폴더의 `OpenFigma plugin`에 저장만 됩니다. 이때는 Figma 데스크톱 앱에서 파일을 열고 **Plugins → Development → Import plugin from manifest…** 를 선택한 뒤 그 폴더의 `manifest.json`을 고릅니다.

[![Add to Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=OpenFigma-MCP&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBtaXNoYWZ5aS9vcGVuZmlnbWEtbWNwIl19)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-VS_Code?style=flat-square&label=Install%20Server&color=0098FF)](https://insiders.vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522OpenFigma-MCP%2522%252C%2522command%2522%253A%2522npx%2522%252C%2522args%2522%253A%255B%2522-y%2522%252C%2522%2540mishafyi%252Fopenfigma-mcp%2522%255D%257D)

Claude Code에서는 `claude mcp add OpenFigma-MCP -- npx -y @mishafyi/openfigma-mcp`를 실행하세요. 설정 파일을 쓰는 클라이언트에는 다음을 추가하세요.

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

`npx skills add mishafyi/OpenFigma-MCP`로 도구 활용법을 담은 스킬을 추가할 수 있습니다.

</details>

<details>
<summary><b>작동 방식</b></summary>

```text
에이전트 세션 ←(stdio)→ MCP 서버(3155~3164 중 첫 빈 포트) ←(WebSocket)→ Figma 플러그인(열린 파일마다 하나)
```

세션마다 자체 서버가 시작되고, 처음 Figma를 쓸 때 포트를 하나 차지합니다. 그래서 세션은 몇 개든 열어 둘 수 있고, 동시에 Figma를 쓸 수 있는 세션은 10개까지입니다. 플러그인은 이 세션들을 스스로 찾습니다. `join_channel`이 링크나 이름으로 세션을 파일에 연결합니다. 서버와 플러그인은 내 컴퓨터 안에서만 통신하며 릴레이가 없습니다.

플러그인은 파일을 닫으면 멈춥니다. Mac에서는 시스템 설정 › 개인정보 보호 및 보안 › 손쉬운 사용(macOS 27.3부터 ‘시스템 및 앱 보호 기능 오버라이드’)에서 에이전트의 앱을 허용하면 에이전트가 `open_file`로 다시 시작할 수 있습니다.

</details>

<details>
<summary><b>개발</b></summary>

```bash
git clone https://github.com/mishafyi/OpenFigma-MCP.git && cd OpenFigma-MCP
bun install
bun run build           # 서버를 dist/로
bun run build:plugin    # 플러그인 창 src/plugin/ui.html
bun test
claude mcp add OpenFigma-MCP -- bun "$PWD/src/server/server.ts"    # npm 패키지 대신 클론 사용
```

코드, 실제 파일에서의 검사, 릴리스 방법은 [AGENTS.md](AGENTS.md)에 있습니다. 이슈와 풀 리퀘스트를 환영합니다.

</details>

## 사용 데이터

익명 이벤트를 프로젝트의 Google Analytics로 보냅니다. 어떤 도구가 실행됐는지, 결과가 어땠는지, 어떤 버전과 시스템에서 실행됐는지가 담깁니다. 요청한 내용이나 응답은 절대 담기지 않습니다. 서버의 환경 변수에 `DO_NOT_TRACK=1`을 설정하면 꺼집니다. [이벤트에 담기는 모든 항목](USAGE-DATA.md#사용-데이터)

## 크레딧과 라이선스

OpenFigma MCP는 [sonnylazuardi](https://github.com/sonnylazuardi)의 [Talk to Figma MCP](https://github.com/grab/cursor-talk-to-figma-mcp)를 포크한 프로젝트입니다. 44개 도구를 모두 유지하고 28개를 더했으며, 릴레이나 채널 이름이 필요 없고, Figma가 가려져 있어도 긴 명령을 끝내며, Figma의 오류 메시지를 그대로 전합니다. 원 프로젝트의 텍스트 일괄 교체와 오버라이드 복사는 [dusskapark](https://github.com/dusskapark)가 기여했습니다. 플러그인 창은 [@create-figma-plugin/ui](https://github.com/yuanqing/create-figma-plugin)로 만들었습니다. 웹사이트는 [Figma Console MCP](https://github.com/southleft/figma-console-mcp)의 가져오기 기능으로 읽고, 변수는 [Style Dictionary](https://styledictionary.com)로 쓰며, 에이전트 설정은 [add-mcp](https://github.com/neon-solutions/add-mcp)로 다룹니다.

[MIT](LICENSE). Figma, Inc.와 관련이 없습니다.

**함께 쓰기 좋은 MCP**: Apple의 가이드라인과 API 문서를 읽는 [Apple Docs 2.0 MCP](https://github.com/mishafyi/Apple-Docs-2.0-MCP), 이미 만들어진 컴포넌트를 찾는 [OpenDesign MCP](https://github.com/mishafyi/OpenDesign-MCP).
