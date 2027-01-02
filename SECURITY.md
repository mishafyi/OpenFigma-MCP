# Security policy

## Report a vulnerability

[Report it privately](https://github.com/mishafyi/OpenFigma-MCP/security/advisories/new), not in a public issue. Say which
version you used, how to reproduce the problem, and what an attacker could do with it.

You'll get an answer within 7 days. Please keep the vulnerability private until a fixed version is out. The advisory
published then will credit you, unless you'd rather stay anonymous.

## Supported versions

Only the [latest version on npm](https://www.npmjs.com/package/@mishafyi/openfigma-mcp) gets security fixes.

## Scope

The server listens on 127.0.0.1 only and refuses web pages. If a web page or another computer still gets through to it, or to
the open Figma file, that's a vulnerability.

By design, so not vulnerabilities:

- `run_script` runs the code your agent writes, inside the open Figma file.
- The Google Analytics keys in the source can only add usage events.
