# MUSS2 V56 browser interface

### Desktop portrait

The PC HUD samples the original frame and 192-pixel face cells with the half-texel inset from V56. Each text field uses a separate double-resolution mask, the local regular V56 UI face (system fallback), original colour rows and a fitted width. The canvas uses physical pixels after HUD scaling. The DOM label and atlas images remain the accessible fallback. The mobile branch keeps its existing CSS layout and images.

Check both fold states, all six labels and the single VIP/star button at 100–200% display scaling. Browser font rasterization can differ from GDI. A matching bounding rectangle alone cannot detect missing ink.

Desktop login reads ID and password together on submission like LoginWin.cpp. A rerender after autofill must preserve both fields, including on remember toggles and ID edits. Login response 00 clears the rejected password and focuses the input for manual re-entry.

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
On Web Mobi, touch_walk.tsx owns one pointer until release or suspension. The eight directions use the 27 degree boundary in Takumi's android_main.cpp SnapVirtualJoystickOctant. Touch can start on the arrows or the centre and move past the rim. A second finger can still use the battle controls. A tap completed before the first rendered frame survives until the next frame. Cancel, rotation, blur and page suspension always clear movement immediately. The active world receives its direction through touchWalk. The same path and stop rules apply to both keyboard and touch. Desktop controls are unchanged.

The login view displays pending and refusal messages. If the same login socket is
unanswered for 15 seconds the view closes it and offers channel selection. It never replays
the password. The shared session ignores login replies from a superseded socket.
Read the live ID and password together on OK or Enter. Reject unrepresentable text or an
extra character before sending. Input case is preserved. Reply 00 and reply 02 are distinct.
JoinServerProtocol.cpp also returns 02 on some account data failures, so it does not prove
a bad password. Never record submitted fields or the contents of login packets.

On the single-server web route, start.tsx waits for the login map and character warm-up before entering server selection. /choi.html also links to the full settings and credits page. HUD, Star, party, splash and hall PNGs come unmodified from the V56 NoriaHUD folder. Party uses a 320px frame with selectable rows, selected member location and confirmed removal. Web-only actions are retained.

Stone uses the supplied calendar atlas. The boss overlay uses the original raw pixels. layout.ts follows native clock grouping and damage formatting. Very long schedules scroll. The reset form preserves server quotes and locks. Other service windows share the stone frame while retaining their existing controls.

pc_windows draws the native minimap rail for VIP and ranking. The other service panels use the item table frame. The fxpreview=1 toolbar only renders offline and only dispatches visuals.

PC service windows use the native rail, table background and inventory slices, with a scrollable body on short screens. The five-page spell gallery is restricted to offline play and uses a transient aim point for projectile previews.

The size control writes the existing game option. Compact HUD adds a reversible 0.85 factor after fitting. Store views use the original 640x429 InGameShop background and the 190x429 NPC pane. Offline spell previews play a local one-shot action without network or combat mutations.

The advanced character panel uses the eight visible PC rates in native order. Empty rates show dashes and no sample data is substituted.

With inventory open, K toggles the extension. The extension purchase panel requires the current server price and a separate confirmation. No mobile release is produced by these web checks.


## Web 0.12

bar.tsx uses the three Look-1 / Look-2 pieces and the V56 atlas. The global UI setting and the compact portrait scale the frame, hit targets and panels together. PK starts off and uses the existing player eligibility checks. The original shop, menu and calendar remain accessible through the shortcuts. The last page of the offline preview shows the five quest prize paths.

MUSS2 replaces the shared helper overlay because the two Helper shortcuts are built into the right edge of the PC bar. Home and End continue to work.

## Web 0.13

siege.tsx uses the inventory frame, SenatusMap and siege minimap art. SpellPreview pages 6, 7 and 8 show the read-only windows, artillery and quest effects. The gallery is confined to offline previews.

## In-game shortcuts

The V56 portrait opens Benefits. Its separate VIP and Star control stays in place.
A tap on the corner map opens the existing move list. Drag and zoom remain map actions.
The left list shows the three shared entry gates and current nearby NPCs. A gate that
is not open links to the server schedule by event ID. Registration and travel require
confirmation. An NPC click rechecks the current actor before handing off to normal
walk and talk. The upper toolbar opens a twelve-action grid above the original bar.
The two collapse preferences are local to the browser, independent of the HUD scale.

## In-world controls

The touch HUD mounts one set of SVG definitions from touch_art.tsx. The control rims, compass and quick_icons.tsx use the dark recesses, warm grey highlights and polished silver studs of the Muss2.top logo over the V56 Party stone. Skill pictures, unread mail and event status keep their own colours. Keep decorations out of hit testing. The existing buttons own the touch bounds, accessibility labels, hotkeys and active state. The joystick translates only the small centre boss. Check inactive, held, assigned and cooldown states at physical phone size.

The lower-left joystick uses the existing eight-way movement path. The joystick, loot, target and attack controls scale together with a minimum size on phones. The mobile belt, event list and top buttons reserve the safe insets. On short screens the list starts folded unless the player chose a state. Test both orientations with portrait widths down to 320 and landscape heights down to 320. A tap on Attack
commits one regular swing. Holding it for one second continues against that monster.
Tap again or walk to release. The target button cycles monsters within ten tiles.
The coin pouch appears for a visible drop in the same range and order as Space.
Three per-character slots use the existing mobile skill storage. Tap an empty slot
or hold a filled one to assign learned skills. Digit bindings are independent.
Auto and its gear use MU Helper, including its server status and safe-zone rules.

For the isolated training scene open /offline?version=MUSS2&class=darkwizard&practice=1&list=off.
A new offline session starts in a clearing with three static targets, a sample coin
and six spells. Cast visuals follow accepted casts. No account, monster damage,
inventory rewards or database transactions are simulated. Ordinary offline play
still starts in town.

## Web PC 0.21

PC signup keeps the shared login screen and replaces its optional registration action. The three native fields and 213x188 frame follow RegisterWin.cpp. Sign-up is online only, on HTTPS or a secure local context. A success fills the ID only. Do not log or persist signup fields.

## Desktop V56 0.26

The desktop portrait swaps its 340 and 136 pixel frames at the same
height and retains the user's scale preference. The inventory and stats
panels reserve their side columns through the projection, keeping picking,
model size and effects aligned. The offline skill bar includes the player
skill rows from all seven classes and the shared set. Use fxpreview=1 and
optionally skill=215 to open the corresponding page. The bar calls only
the visual steps. Some steps need a valid target, summon or equipment.

### Touch windows

The MUSS2 touch HUD installs the viewport observer in touch_window_host.ts.
It fits the visible viewport inside the safe insets and recalculates after
keyboard, rotation, window stack or interface-size changes. The options page
is a sibling of the world, so the observer watches their common app root.
Atlas windows retain their native coordinates. Visible 190 by 429 panels
share the available space. Service panels and options keep scrollable bodies.
The touch move list shows all ordered entries with the same eligibility and
warp callbacks. The desktop window keeps its original wheel and thumb.
Test at phone size with mobile=1 and compare the desktop with mobile=0.

### Touch dialogue and V56 item windows

The touch overrides for quests and trade reuse the original actions, page
indices and item controls. QuestCopy scrolls inside the dividers and keeps
the complete answer text. The desktop branch still renders the native rows.
Each item grid is measured in the 190 x 429 local frame with a 20px cell,
using NewUITrade.cpp, NewUIStorageInventory.cpp, NewUIMixInventory.cpp,
NewUIMyShopInventory.cpp and NewUINPCShop.cpp. The mirror is 20 x 27 at
(85,125) from NewUIDoppelGangerWindow.cpp:196. The two Rena chips are 20px
at (70,200) and (70,242) from NewUIGoldBowmanLena.cpp:278 and _define.h.

Touch users can enable the optional window measurements under Chức năng,
visit the target NPC or service and return to the same menu. Only static
categories, rounded frame dimensions and geometry warnings are retained
in memory. A full reload clears the results. This tool sends no packets
and cannot verify the outcome of an operation on the live server.

## Web PC 0.33.0

The desktop HUD follows Winmain.cpp and NewUIMainFrameWindow.cpp. It projects the 640 by 480 stage independently on X and Y. Buffs retain source atlas cells and use the NewUIBuffWindow.cpp destination of 15 by 19, starting at 220,15 with a 20 by 24 step. The mobile layout retains its existing scaling. F10 toggles the native camera controls. F11 restores the default view.

M opens the native MoveReq list even with stale bindings. Online moves send the selected index and wait for the GameServer. The MUSS2 packet list registers the ten-byte Move.h reply by code and length because byte 3 is alignment padding. The offline demo reads the client gates, with the supplied Move.xml targets for the two Aida placeholders. The MUSS2 profile has no Master window, A binding, skill tree requests or Master experience display.

## Web PC 0.34.0

The desktop skill, command and status cells now use the Look-2 sheets. Skill 3 continues to use the top-level Interface sheet. The two versions of command reuse the same original texture. Source rectangles stay in texture pixels, and linear scaling is limited to the client sheets listed in the MUSS2 profile.

The desktop move window uses the V56 font settings, column coordinates and 27 visible lines from NewUIMoveCommandWindow. Scroll to reach the last four rows. The browser loads the supplied English MoveReq table directly, validates complete records and allows a manual retry on a failed read. The mobile sheet keeps its existing layout. Foreground frames also check the shared live packet deadline to avoid skipping an interval when the timer runs early. Server limits, login and transactions remain authoritative.
