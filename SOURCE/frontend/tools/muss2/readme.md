# MUSS2.TOP browser adaptation

InstallWebPcProfile.ps1 is for a fresh Web PC staging folder. It checks the
owner's actual Sub PK policy and the entry module against a known release hash.
The optional web profile is separate from the native Windows client verifier.
A required native verifier, missing settings or any mismatch stops installation.
Keep server checks intact. Only a public, build-specific manifest is written.
Repeat the policy check on every server change. Do not copy policies between sites.

The browser renderer is the licensed OpenMu-Client-Babylon engine. Its project credits remain
unchanged and reachable with Ctrl+F8. MUSS2's Windows client remains the reference for assets
and server behavior. No Windows executable or DLL runs inside the browser.

`asset_store.ts` reads only public game resource types from the official client's Data folder.
It resolves the existing SharedStore aliases without extracting or changing that folder.
`vite_assets.ts` mounts this store at `/Data/` for development and preview.

Configuration is in `muss2.web.config.json`. The user confirmed `160.30.161.189`; a read-only
ConnectServer query on 44405 returned Sub PK id 20 and GameServer 55901. `serve.ts` provides a
pinned binary WebSocket/TCP relay; `legacy_transport.ts` ports only the supplied Windows
transport routines for those configured GS sockets. The initial offline scene exercises the
renderer and movement; it is not evidence that every online feature is compatible.

Run the colocated tests with `bunx vitest run tools/muss2/asset_store.test.ts`.

`export_assets.ts` uses the existing `shipsDataFile` rules to export just the raw resources
the browser requests. It resolves official SharedStore entries first and fills absent stock
browser sprites from this repository's Data tree. The portable server reads the resulting
plain files without shipping Windows DLLs or the full reference client.

The export also includes all public World87/89/90 resources needed by MUSS2's custom maps.
Their converted-tree terrain/tile counterparts are version-owned in game-assets-muss2.

`export_cash_catalog.ps1` reads a developer-selected GS Data folder and creates a new
version directory with IBSPackage/IBSProduct and an audit report. It takes numeric IDs
and prices from GS, optional display names/gift flags from a matching client catalog,
and omits packages referring to absent products. It never changes GS/DS/SQL and refuses
to overwrite an output version. Review its report and live prices before publishing.

`node_runtime/` provides an alternative HTTP/WebSocket adapter for the Windows2012R2
compatibility kit. It reuses this folder's policies and transport unchanged. The existing
Bun gateway remains available on modern machines; the2012R2 kit uses official Node18
and IIS/ARR rather than Bun/Caddy. See [node_runtime/readme.md](node_runtime/readme.md).
