# Security Specification — BestMe Firestore Rules

## 1. Data Invariants
1. **Strict Invite-Only Gate**: No uninvited user may read or write any player document or subcollection. Access requires an authenticated Google user with `email_verified == true` whose lowercase email matches either the organizer (`nkatribouzas@gmail.com`) or an existing `/invitedEmails/{email}` document.
2. **Zero Cross-Player Visibility**: A player (`request.auth.uid`) can ONLY read (`get`) and write her own `/players/{userId}` document and subcollections (`/games/my_criteria`, `/games/mirror_or_warning`, `/games/say_no_keep_friendship`, `/games/whos_on_my_team`, `/games/jar_of_rocks`, `/games/eisenhower_matrix`, `/games/pareto_80_20`, `/games/hours_168`, `/games/two_good_things`, `/games/success_cycle`, `/games/inner_critic`, `/games/failure_lab`, `/games/how_to_tell_bad_news`, `/games/relationship_accounts`, `/games/energy_bars`, `/games/bars_dashboard`, `/games/what_if_simulator`, `/games/three_circles`, `/games/state_breaker`, `/games/what_do_i_need`, `/games/quotes_state`, `/npcFriends/{friendId}`, `/library/{cardId}`, `/lessons/{lessonId}`, `/barPeople/{personId}`, `/barLogs/{logId}`, `/energyDays/{dateId}`, `/barPlans/{planId}`, `/stateBreakerRuns/{runId}`). No user—not even the organizer—can read or write another player's private data.
3. **No User Enumeration**: `allow list` is `false` on `/players` and `/players/{userId}/games`. No client can list `/invitedEmails` except the organizer. An invited user can only `get` `/invitedEmails/{myOwnEmail}` to verify her own invitation status.
4. **No Shadow Fields / Size Exhaustion**: Every write validates `keys().hasAll(...)` and `keys().hasOnly(...)` on create, `affectedKeys().hasOnly(...)` on named update actions, strict type & `.size()` limits on all strings and bounded arrays, and `request.time` on server timestamps. Unknown `gameId` documents under `/games` are denied by default.

## 2. Adversarial ("Dirty Dozen") Payloads Blocked
1. Unauthenticated read on `/players/alice`. -> DENIED
2. Authenticated but uninvited stranger creating `/players/stranger`. -> DENIED
3. Invited sister A reading `/players/sisterB/games/my_criteria`. -> DENIED
4. Invited sister A listing `/players` to discover other accounts. -> DENIED
5. Organizer (`nkatribouzas@gmail.com`) reading `/players/sisterA/library/card1`. -> DENIED
6. Unverified email spoof trying to claim organizer or invited email. -> DENIED
7. Creating `/players/alice` with `uid: "bob"` (identity spoofing). -> DENIED
8. Shadow field injection (`isAdmin: true`) on `PlayerProfile` create or update. -> DENIED
9. Oversized 10KB string injected into `closingCommitment` or `npcFriends/{id}.name`. -> DENIED
10. Unbounded array (`selectedValues` with 25 items or `ratings` with 50 items). -> DENIED
11. Client-forged `createdAt` or `updatedAt` timestamp not equal to `request.time`. -> DENIED
12. Non-organizer creating or listing `/invitedEmails` to invite strangers or scrape emails. -> DENIED
