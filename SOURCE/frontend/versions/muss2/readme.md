# MUSS2.TOP browser profile

Reuses the standard protocol and renderer while declaring the version and serial from the
supplied MainInfo.ini. The encoded version field is `40001`, as the supplied GameServer reads
it in MapServerManager.cpp:73-78. The relay applies the existing outer transport routines only
to the configured GameServer endpoints, leaving ConnectServer traffic unchanged.

Web boot example: `/online?version=MUSS2&cs=160.30.161.189:44405&ws=ws://127.0.0.1:57080&list=off`.
For the renderer without a game session use `/offline?version=MUSS2&list=off`.

`packets/` adds the native V56 feature frames without changing the base lists. `features/`
owns Star session/serial fences, server-confirmed Reset and VIP, Boss/Calendar state and
normalization of the native padded entry and 32-bit vitals. `ui/` installs the listeners once
through the version lifecycle and adds the original V56 portrait/Star atlases.

Verified locally: public CS/GS greeting, browser rendering/movement/login screen, native C++
x86 layouts, browser requests accepted by the delivered GS session header, transaction UI
fences and stale-sub rejection. Account gameplay and financial transactions on real VPS/SQL
remain developer acceptance. Additional custom modules, OS/HWID policy, load/mobile testing
and complete V56 equivalence are outstanding; no machine identity or server check is faked.
