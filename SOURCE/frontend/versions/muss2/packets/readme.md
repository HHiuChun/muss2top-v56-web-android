# MUSS2 packet additions

Web PC recognizes the six-byte V56 client check request on its game socket.
The handler validates the complete request before passing it to the web profile.
The mobile packet set does not register this addition.

Adds the exact V56 Star, Boss and Calendar F3:E2 sizes, FC:69 ResetRules quote,
native custom reply code 35 and extended character information/calculation frames.
The base Season 6 lists and their handlers remain intact. Financial requests are emitted by
the feature state through the existing session serializer.

The character profile accepts the 104-byte F3/F3 stats, counted F3/F9 party positions and 12-byte 4E/1A bag expansion update.


## Web 0.12

The short quest and match frames use the version-owned dispatch names Muss2Quest and Muss2MatchScore. adventure.ts validates the full shape before delivery to shared listeners.

## Web 0.13

Native siege routing keeps the B2 1A shop tax handler. Unrelated BF and B9 replies are left in the base packet set. Ordinary 30 responses continue through NpcWindowResponse.

## Web PC 0.21

The PC packet list maps C1 F1 12 of length 5 to Muss2Registration, separate from F1 01 login. Only the current socket may resolve a pending creation.
