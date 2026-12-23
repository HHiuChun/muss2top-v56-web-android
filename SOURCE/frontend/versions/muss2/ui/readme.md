# MUSS2 V56 browser interface

Keeps the standard browser screens and adds version-owned windows. The portrait uses the
unchanged official V56 atlas in both expanded and compact modes, with one `VIP | ★` cartouche.
Star uses the unchanged native Star atlas. Reset, VIP and Calendar are browser panels driven
by server replies. Pending or missing data disables financial actions; only confirmed replies
change balances, active Reset and VIP status. Escape and drag use the shared window manager.

Source image hashes are verified against the official client during packaging. The DLLs do
not run in JavaScript. Remaining native windows and OS-specific functionality have not all
been ported. Protected project credits and Ctrl+F8 stay intact.

`extras.tsx` exposes the native service panels, item fingerprint selection, explicit
confirmation and pending states. The version replaces the party window under its existing
registry id, retaining its toolbar/key binding and nearby-player trade/shop actions while
displaying up to ten native party rows. Server-triggered refine, Loa and Buff panels use
the same store; no incoming open instruction automatically performs a purchase or craft.
Native configuration text catalogs are under `public/muss2`; donation defaults to disabled
until the operator supplies verified bank details. Credits remain the original window.
On touch screens, touch_walk.tsx scales the Takumi pad (android_main.cpp:2267) and owns one pointer until release or suspension. The active world receives its direction through touchWalk. The same path and stop rules apply to both keyboard and touch. Desktop controls are unchanged.

The login view displays pending and refusal messages. If the same login socket is
unanswered for 15 seconds the view closes it and offers channel selection. It never replays
the password. The shared session ignores login replies from a superseded socket.

On the single-server web route, start.tsx waits for the login map and character warm-up before entering server selection. /choi.html also links to the full settings and credits page. HUD, Star, party, splash and hall PNGs come unmodified from the V56 NoriaHUD folder. Party uses a 320px frame with selectable rows, selected member location and confirmed removal. Web-only actions are retained.

Stone uses the supplied calendar atlas. The boss overlay uses the original raw pixels. layout.ts follows native clock grouping and damage formatting. Very long schedules scroll. The reset form preserves server quotes and locks. Other service windows share the stone frame while retaining their existing controls.

pc_windows draws the native minimap rail for VIP and ranking. The other service panels use the item table frame. The fxpreview=1 toolbar only renders offline and only dispatches visuals.

PC service windows use the native rail, table background and inventory slices, with a scrollable body on short screens. The five-page spell gallery is restricted to offline play and uses a transient aim point for projectile previews.

The size control writes the existing game option. Compact HUD adds a reversible 0.85 factor after fitting. Store views use the original 640x429 InGameShop background and the 190x429 NPC pane. Offline spell previews play a local one-shot action without network or combat mutations.
