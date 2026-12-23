# Node gateway

An alternative HTTP/WebSocket adapter for Windows Server 2012 R2. The browser build and game
features stay unchanged. `server.ts` reuses the existing asset store, endpoint policy and
transport implementation, without changing their wire format. It never starts on import.
`main.ts` reads the portable configuration and starts the loopback listener explicitly.

Install the local pinned dependencies with Bun on a modern build machine. Bundle `main.ts`
for Node/CommonJS, then run the bundle with official Node18.20.8 x64. Runtime installation
does not require npm, Bun, TypeScript or native addons. Node18 is EOL; this is a compatibility
profile, not current vendor support. Do not skip the runtime OS check. The old VPS serves
the gateway only; players need a current WebGL browser on their own device.

WebSocket frames are binary only, limited to64KiB. The adapter preserves the configured
origin/endpoint allowlists,256-session cap, connect/idle timeouts and1MiB queue limits.
It closes sockets on shutdown, and does not reconnect or replay game packets. Serve HTTPS
through IIS8.5/ARR3 or a maintained external reverse proxy; keep the gateway at loopback.

The colocated tests use only local fixture files and loopback TCP echo servers. Deployment
acceptance on an actual2012R2 VPS and real game accounts remains a separate step.
