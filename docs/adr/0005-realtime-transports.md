# 0005 — Real-time transports: SSE for observation

**Status:** Accepted
**Date:** 2026-10 (Tasks 93–96 shipped; recorded in Task 109)
**Deciders:** Platform + Security

## Context

Three surfaces needed live data (Tasks 93–96): the admin audit tail, the
Zero-Day desk's broadcast progress, and the scan terminal. They are not the
same problem. The first two are pure observation — the browser never says
anything back. The third is a control channel: an operator can abort or kill a
running scan, which is the platform's most dangerous verb set. Choosing one
transport for all three would either give a read-only log a write channel it
does not need, or force the terminal to fight a one-way pipe.

## Decision

1. **SSE for observation, WebSocket for control — and nothing else.** The
   audit tail and broadcast progress are `text/event-stream` over plain HTTP:
   every proxy, WAF and load balancer in front of the API already handles it,
   `EventSource` reconnects natively, and there is no write direction to
   secure. The scan terminal that was the only WebSocket was removed, so the
   platform currently has no WebSocket surface.
2. **Replay is a first-class property, implemented differently per transport.**
   SSE carries `id: <seq>` on every entry frame, so a reconnecting client's
   `Last-Event-ID` replays up to 200 missed entries from the database before
   going live. Progress frames
   are never replayed — a stale percentage misdescribes the present.
3. **Every frame is parsed with its contract schema on both ends.**
   `AuditStreamEvent`, `BroadcastStreamEvent` — the relay
   forwards nothing it has not validated, and the client renders nothing it has
   not validated. A malformed frame is dropped and logged, never thrown on and
   never echoed.
4. **Backpressure drops the reader, never buffers for it.** Above 1 MB
   unwritten, the connection is closed (SSE) or the socket is (WS, code 1013).
   Holding log entries in memory for a client that is not reading them is how
   an API runs out of memory, and a security console that falls behind should
   reconnect and replay, not be carried.
5. **Caps are per person, not global.** Five audit streams per user,
   400 process-wide: one browser in a reconnect loop
   must not take the console away from the rest of the team.

## Consequences

- SSE cannot resume a broadcast progress stream (no ids: it is idempotent
  state, not a log), so a reconnect re-snapshots instead. Correct for state,
  and the reason the two streams differ.
- Anything new that wants to "just use websockets" now has to argue against a
  recorded decision.

## Enforcement

- `apps/api/src/conformance/route-table.test.ts` knows every route; the stream
  routes are listed in `NO_JSON_RESPONSE` with their guards asserted.
- Browser-side hooks are tested with fake `EventSource`, so the
  client's parsing and fallbacks are covered without a server.
