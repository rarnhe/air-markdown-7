# Node MVP test report

- Commit: 68ec7b28b7b983db170b6fef15d0bee13d16aa80
- Result: **FAIL** (setup or tests incomplete)

## Node CLI: windows-latest

```text
Commit: 68ec7b28b7b983db170b6fef15d0bee13d16aa80
v24.24.0

> air-markdown-7@1.0.0 typecheck
> tsc --noEmit

src/hosts/wsh.ts(2,9): error TS2305: Module '"../adapters/activex-http.ts"' has no exported member 'serveRegFreeHttp'.
src/hosts/wsh.ts(6,19): error TS7006: Parameter 'host' implicitly has an 'any' type.
src/hosts/wsh.ts(6,24): error TS7006: Parameter 'token' implicitly has an 'any' type.

```

## Node CLI: macos-latest

```text
MISSING

```

- Aggregate: **FAIL**
- Actions: https://github.com/rarnhe/air-markdown-7/actions/runs/52778577514
