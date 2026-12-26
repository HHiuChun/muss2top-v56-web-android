# MUSS2.TOP browser profile

The tab and installed web app use Muss2.top. The project icon files in public/icons match the seven PNG resources in the V56 Main executable.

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


## Web 0.12

Web 0.12 adds the Season 2 frame and V56 tool buttons, native quest and match responses, four NPC crafting services and job-change visuals. The server remains authoritative. Account, economy, event and visual parity on the live deployment still require in-game comparison.

## Web 0.13

The profile adds PC siege and service windows. The optional offline window gallery is labelled and cannot perform server actions.


## Web 0.17

The browser uses the version-owned V56 UI and the existing web renderer. It does
not run Main.exe. The same gateway and server list serve both input layouts.
Open /choi.html to choose Web PC or Web Mobi. The default uses the primary
pointer and touch capability, independent of the viewport size. The mobile
query parameter on /online or /offline overrides detection (0 for desktop,
1 for touch). The launcher forwards that choice with the server URL.

Desktop keeps the portrait, VIP/star entry, minimap and bottom bar. U opens
the four-row menu. H opens events, F8 ranking, X CashShop, Z Helper settings
and Home toggles Helper. Backslash hides the HUD by default. Explicit key
reassignments take priority. Ctrl+F8 still opens the project credits.
Touch adds the event and NPC list, quick actions, movement, monster attacks,
skill assignment, loot and Auto controls. The practice flag is for offline QA.
Test character login and server actions separately on the configured server.


## Web 0.18

Desktop only. NewUIHotKey.cpp, CGMCameraWorld.cpp, ZzzInterface.cpp and the
two BimNewUI guide and configuration windows define the input and window layout.
F1 displays eight topics from the official Vietnamese text table, with a local
Guild summary and without the legacy phone number. Text describes the client
defaults. The server decides rewards and costs.

U opens the four-row menu. The fourth entry opens configuration, with the
feature list reachable through Chức năng. Use F9 for reduced effects, F10 for
wheel zoom and middle drag, and F11 to restore the map view. Fullscreen moved
to configuration on desktop. End holds the current skill at the pointer outside
safe zones. Clicking, changing maps, losing focus or opening chat stops it.
No custom skill packet, cooldown or target eligibility was added. Display
presets are session-scoped. The mobile layout keeps its existing controls.

Native system tray handling, installation-specific Windows options, complete
advanced VIP automation and account-based VPS acceptance are still outstanding.

## Web PC 0.33.0 acceptance

Desktop rendering starts at the supplied 35 degree / 1000 unit camera. See ui/readme.md for input, HUD and offline map checks. The two live speed fields follow the supplied GameServer Protocol.h. A server-initiated end of the session directs the player back to server selection with a notice. An explicit quit and Ctrl+F8 retain the original credits. No credentials or gameplay requests are replayed. The developer still needs to verify the live server build, idle sessions, level and Zen restrictions, and map changes with an authorized account.

## Web PC 0.34.0

The desktop move window uses the V56 font settings, column coordinates and 27 visible lines from NewUIMoveCommandWindow. Scroll to reach the last four rows. The browser loads the supplied English MoveReq table directly, validates complete records and allows a manual retry on a failed read. The mobile sheet keeps its existing layout. Foreground frames also check the shared live packet deadline to avoid skipping an interval when the timer runs early. Server limits, login and transactions remain authoritative.
