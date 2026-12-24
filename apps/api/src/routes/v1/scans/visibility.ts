/**
 * Organisation-scoped scan visibility, defined once.
 *
 * Self-service jobs are visible throughout their lifecycle because the API has
 * recorded the customer's authorisation attestation. Legacy jobs remain hidden
 * until the Mandatory Admin Review Gate has approved and released them.
 *
 * Every client-facing scan query uses `clientVisibleWhere`; list, detail,
 * findings and report access therefore share the same predicate:
 *
 *   organisation matches AND (self-service attestation exists OR legacy gate released)
 *
 * A job belonging to another organisation is omitted from lists and answered
 * with 404 on direct fetch. It never leaks existence through a 403 response.
 */
import type { ReviewGateState } from '@vunvault/db/enum-values';

/** Legacy jobs become visible after this gate state; self-service uses its attestation. */
export const CLIENT_VISIBLE_GATE: ReviewGateState = 'approved_released';

/** Gate states withheld for legacy jobs without a self-service attestation. */
export const HIDDEN_GATE_STATES: readonly ReviewGateState[] = [
  'not_eligible',
  'in_review',
  'held_blocked',
  'blocked_payment',
];

/** The table alias every scan query uses for `scan_jobs`. */
export const SCAN_JOBS_ALIAS = 'sj';

export interface ClientVisibility {
  /** SQL predicate. The organisation id is bound, never interpolated. */
  fragment: string;
  /** Bind values for `fragment`, in order. */
  values: unknown[];
}

/**
 * The shared visibility predicate for one organisation.
 *
 * `orgPlaceholder` is the positional parameter the caller has already reserved for
 * the org id (`$1` by convention: pass the org id as the first bind value).
 */
export function clientVisibleWhere(orgId: string, orgPlaceholder = '$1'): ClientVisibility {
  return {
    fragment: `${SCAN_JOBS_ALIAS}.org_id = ${orgPlaceholder}::uuid and (${SCAN_JOBS_ALIAS}.self_service_authorised_at IS NOT NULL or ${SCAN_JOBS_ALIAS}.review_gate_state = '${CLIENT_VISIBLE_GATE}')`,
    values: [orgId],
  };
}

/**
 * The same rule in memory, for services that already hold a row. A route must not
 * use this to repair a query that forgot the predicate — the query is the control.
 */
export function isClientVisible(
  row: { orgId: string; reviewGateState: string; selfServiceAuthorisedAt?: string | null },
  orgId: string,
): boolean {
  return (
    row.orgId === orgId &&
    (row.selfServiceAuthorisedAt != null || row.reviewGateState === CLIENT_VISIBLE_GATE)
  );
}
