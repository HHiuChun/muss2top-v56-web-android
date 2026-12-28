# MUSS2 native features

Web PC uses the optional Sub PK deployment profile in assets/pc-check/server.json.
The web checksum binds the current request to the checked web entry module.
The client verifies the entire module digest. The legacy four-byte report is
a content checksum only. This does not attest Windows files, hardware, or the
player. A native-only deployment must use its own supported verifier instead.
Missing or stale policy, a different module, a different server, an unaccepted
socket or a map transfer cannot start a new response. Late work is discarded.
No account, identity or transaction is resent.

The wire codecs follow the supplied V56 `star_client_wire.h`, ResetRules quote extension,
`CustomPacketData.h` and native `CustomBuyVip.txt`. All state changes remain on the game
server. The browser never edits jewel balances, VIP status or reset results optimistically.

`state.ts` owns transaction and session fences. No pending financial request is automatically
replayed after timeout, disconnect, character switch or sub switch. A fresh server snapshot
is required before another action. `net.ts` installs listeners through the version UI's
lifecycle; other versions keep their packet set and windows.

Tests cover malformed frames, native offsets, stale snapshots, duplicate replies, serial
ordering, timeout recovery and character/sub isolation. They do not replace live VPS/SQL
acceptance. Desktop-only machine identity and OS anti-cheat require a server-approved web
policy; no fake machine identity is sent.

The 0.3 additions follow the supplied plaintext GS/client structures: bank, ten-member
party, ranking, benefits, Gacha, accounts, event timers and war boards, guild upgrade,
alchemy, item swapping/refining, grade crafting and the current clean Hanzo bridge.
Hanzo uses contextual tokens and item fingerprints. Bag material counts reproduce the
native loose/bundle conversion and never include bank balances. Grade crafting is the
separate code-11 three-item operation, not character Star progression.

Legacy transactions lack request ids. A shared pending lane prevents overlapping financial
actions; timeout requires synchronization or relog, never an automatic resend. Repeated
bank and reward counters do not by themselves confirm a mutation. These client guards do
not prove exactly-once GS/DS/SQL behavior or replace concurrent live acceptance.

`gameplay.ts` and `login.ts` adapt native field layouts while keeping established transport
and encoded credentials unchanged. Version-owned adapters feed the existing hero handlers;
ordinary Season 6 remains on its original login/map-auth layouts. Native x86 fixtures and
framed socket integration tests exercise these seams without a player account.

The 0.4 shop codecs use the supplied PCPoint/CashShop headers: padded native PC balances
and dual prices, packed D2 balances, versioned IBS catalogs, buy/gift, storage/gift pages,
claims and period updates. `shops.ts` shares the financial pending lane with NativeExtras.
Catalog packages without product definitions are disabled. Only current-socket replies
can enter the version adapter; ordinary NPC stock still reaches its original handler.
The catalog export helper reads actual GS data without modifying it and reports unsafe
package references instead of fabricating products. Live GS/DS/SQL acceptance is separate.

Maps 86/88/89 and native model/tint/cape registrations now live in `../content`. Exact
The nine CEffect assignments now use the supplied CustomCloak.cpp programs in `../content`,
including native effect59's default branch. The waterring material uses a documented native
waternecklace alias because its original texture was absent from supplied archives.
Private VPS patches, full visual equivalence and production readiness remain separate from
local source-fixture and browser acceptance.

Login uses the request opcode F1:21 in Protocol.cpp:685-690 and SendRequestLogIn in
wsclientinline.h:215-242. The F1:01 comment in Protocol.h is stale for requests. F1:01 is
the response (Protocol.cpp:2918). Both 10-byte ID fields carry the same encoded ID.
LoginWin.cpp:73 limits input to ten characters. The password field is padded to twenty
bytes before the existing encoding routine runs, giving a 69-byte frame before transport.

Install the profile graphics defaults, castle registration and spell overlays on the version UI lifecycle. Offline effects preview sends no gameplay commands.

NativeShops.preview is limited to offline sessions. The storefront stays unaccepted and transactions cannot run in this state.

The native roster, entry and 4E/1A notifications set warehouse and inventory capacity. F3/F3 supplies VIP expiry and the eight displayed character rates. F3/F9 updates existing party members by name without replacing their health or leader.

A positive price from the current 136-byte entry or 4E/1A reply enables a confirmed C1/35 bag purchase. Quote identity and the existing single pending action guard prevent stale or repeated submissions. Only the server reply changes capacity.


## Web 0.12

adventure.ts validates the packed F6 quest family, aligned A3 and A4, and disambiguates 0x93 by count and size. Event ticket searches stop before personal shop slots. The score, quest and reward adapters check the connection first.

## Web 0.13

siege.ts reads packed and padded x86 packets for siege, guilds, forts, artillery and Lucky Coin. It retains exact 64-bit treasury values, correlates pending operations and waits for a fresh server response. HP tiers follow the supplied Sub PK CastleSiege.xml.

## Web PC 0.21

Registration follows SendRequestCreate (wsclientinline.h:247). Pad the three fields independently. Bind one request to the current game socket. A timeout requires channel selection, with no automatic replay or login.
