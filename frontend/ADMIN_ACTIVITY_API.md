# Admin activity and email integration

The dashboard uses the existing admin tract and subscriber endpoints. Tract views are cumulative page opens. They do not identify readers or establish that someone finished reading. Site visit history and email delivery are not currently recorded.

## Suggested backend contract

Add an authenticated `GET /admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` endpoint. Return a timezone and date range, totals for site visits, distinct anonymous sessions, tract opens and completed reads, and daily counts. Include top tracts with opens and completed reads.

Add a public `POST /analytics/events` endpoint accepting an event such as `{ "type": "tract_open", "slug": "example", "session_id": "opaque-random-id" }`. Support `site_visit` and `read_complete` too. Define a completion rule using the end of the article and minimum active reading time. Deduplicate within sessions, exclude admin previews, and rate limit submissions. Use a short lived random session identifier and a retention policy. Anonymous sessions cannot reveal a visitor's name or email. Review consent requirements before collecting identifiers.

For notifications, enqueue a delivery job when a tract first transitions to published. Avoid sending again on every edit. Send only to active subscribers with consent, provide an unsubscribe link and process unsubscribe requests. Use a unique delivery key per publication and subscriber to prevent duplicate sends on retry. Record delivery status and failures for an admin view. Configure the mail provider and verified sending domain on the backend.

Suggested authenticated endpoints for the future notification screen are `GET /admin/notifications` for job status and `GET /admin/notifications/{id}/deliveries` for paginated results. Define a retry endpoint for failed deliveries. Keep provider credentials on the backend.

Once these endpoints are available, connect dashboard date filters, visit charts and notification status to them. The existing dashboard does not call these proposed endpoints.
