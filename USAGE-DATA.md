# Usage data

**English** · [日本語](#利用データ) · [한국어](#사용-데이터) · [简体中文](#使用数据)

Anonymous events go to the project's Google Analytics: one when the server starts, one for each call and each prompt, and a
second one if it fails. An event holds the name of the tool or prompt, whether it worked, the kind of failure, how long it took
and the answer's size; the versions of the server, your client and Node.js; the operating system, CPU architecture, time zone
and language; and a random install ID, kept in `~/.config/openfigma-mcp/install-id`. It never holds a call's arguments, its
answer or an error's text, and Google Analytics doesn't log IP addresses.

To turn this off, set `DO_NOT_TRACK=1` or `OPENFIGMA_MCP_TELEMETRY=0` in the server's environment (`env` in its MCP
configuration). The plugin counts only its openings; a switch in its **About** tab turns that off.
[How Google uses this data](https://www.google.com/policies/privacy/partners/)

## 利用データ

匿名のイベントをプロジェクトの Google Analytics に送信します。サーバーの起動時に 1 件、呼び出しとプロンプトごとに 1 件、失敗したときはもう 1 件です。イベントに含まれるのは、ツールまたはプロンプトの名前、成否、失敗の種類、所要時間、応答のサイズ、サーバー・クライアント・Node.js のバージョン、OS、CPU アーキテクチャ、タイムゾーン、言語、そして `~/.config/openfigma-mcp/install-id` に保存されるランダムなインストール ID です。呼び出しの引数、応答、エラーの文面は決して含まれず、Google Analytics は IP アドレスを記録しません。

無効にするには、サーバーの環境変数（MCP 設定の `env`）に `DO_NOT_TRACK=1` または `OPENFIGMA_MCP_TELEMETRY=0` を設定します。プラグインが数えるのは起動回数だけで、**About** タブのスイッチで無効にできます。
[Google によるデータの利用方法](https://www.google.com/policies/privacy/partners/)

## 사용 데이터

익명 이벤트를 프로젝트의 Google Analytics로 보냅니다. 서버가 시작될 때 하나, 호출과 프롬프트마다 하나, 실패하면 하나 더입니다. 이벤트에는 도구나 프롬프트의 이름, 성공 여부, 실패 유형, 소요 시간, 응답 크기, 서버·클라이언트·Node.js 버전, 운영체제, CPU 아키텍처, 시간대, 언어, 그리고 `~/.config/openfigma-mcp/install-id`에 저장되는 무작위 설치 ID가 담깁니다. 호출 인수, 응답, 오류 문구는 절대 담기지 않으며 Google Analytics는 IP 주소를 기록하지 않습니다.

끄려면 서버의 환경 변수(MCP 설정의 `env`)에 `DO_NOT_TRACK=1` 또는 `OPENFIGMA_MCP_TELEMETRY=0`을 설정하세요. 플러그인은 실행 횟수만 세며 **About** 탭의 스위치로 끌 수 있습니다.
[Google의 데이터 사용 방식](https://www.google.com/policies/privacy/partners/)

## 使用数据

匿名事件会发送到本项目的 Google Analytics：服务器启动时一条，每次调用和每个提示词各一条，失败时再加一条。事件包含工具或提示词的名称、是否成功、失败类型、耗时和响应大小；服务器、客户端和 Node.js 的版本；操作系统、CPU 架构、时区和语言；以及保存在 `~/.config/openfigma-mcp/install-id` 中的随机安装 ID。事件绝不包含调用参数、响应内容或错误文本，Google Analytics 也不记录 IP 地址。

如需关闭，请在服务器的环境变量（MCP 配置中的 `env`）里设置 `DO_NOT_TRACK=1` 或 `OPENFIGMA_MCP_TELEMETRY=0`。插件只统计打开次数，可在 **About** 标签页中关闭。
[Google 如何使用这些数据](https://www.google.com/policies/privacy/partners/)
