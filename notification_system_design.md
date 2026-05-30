# Stage 1

Assume a front-end developer colleague has asked for REST API design, contract, and structure to display notifications to users when they are logged in. This document defines the core notification actions, the API endpoint set, request/response payloads, headers, JSON schemas, and a real-time delivery approach.

## Core notification actions

- Create a new notification for a user
- Fetch notifications for the logged-in user
- Filter notifications by read status or type
- Mark a notification as read
- Mark a notification as unread
- Delete a notification
- Apply bulk notification actions
- Deliver real-time notification updates while a session is active

## Stage 1: API Endpoints

### 1. Create notification

- Method: `POST`
- URL: `/api/notifications`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`

#### Request JSON

```json
{
  "userId": "string",
  "type": "string",
  "title": "string",
  "message": "string",
  "metadata": {
    "source": "string",
    "linkId": "string"
  },
  "priority": "low|medium|high",
  "url": "string"
}
```

#### Response JSON

```json
{
  "notificationId": "string",
  "userId": "string",
  "type": "string",
  "title": "string",
  "message": "string",
  "metadata": {
    "source": "string",
    "linkId": "string"
  },
  "priority": "low|medium|high",
  "url": "string",
  "isRead": false,
  "createdAt": "2026-05-30T14:00:00Z"
}
```

### 2. Get user notifications

- Method: `GET`
- URL: `/api/notifications`
- Headers:
  - `Authorization: Bearer <token>`
- Query parameters:
  - `page` (optional, default: 1)
  - `pageSize` (optional, default: 20)
  - `status` (optional, values: `all`, `read`, `unread`)
  - `type` (optional)

#### Response JSON

```json
{
  "userId": "string",
  "page": 1,
  "pageSize": 20,
  "total": 52,
  "notifications": [
    {
      "notificationId": "string",
      "type": "string",
      "title": "string",
      "message": "string",
      "metadata": {
        "source": "string",
        "linkId": "string"
      },
      "priority": "low|medium|high",
      "url": "string",
      "isRead": false,
      "createdAt": "2026-05-30T14:00:00Z",
      "readAt": null
    }
  ]
}
```

### 3. Mark notification as read

- Method: `PATCH`
- URL: `/api/notifications/{notificationId}/read`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`

#### Request JSON

```json
{
  "readAt": "2026-05-30T14:05:00Z"
}
```

#### Response JSON

```json
{
  "notificationId": "string",
  "isRead": true,
  "readAt": "2026-05-30T14:05:00Z"
}
```

### 4. Mark notification as unread

- Method: `PATCH`
- URL: `/api/notifications/{notificationId}/unread`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`

#### Response JSON

```json
{
  "notificationId": "string",
  "isRead": false,
  "readAt": null
}
```

### 5. Delete notification

- Method: `DELETE`
- URL: `/api/notifications/{notificationId}`
- Headers:
  - `Authorization: Bearer <token>`

#### Response JSON

```json
{
  "notificationId": "string",
  "deleted": true
}
```

### 6. Bulk notification actions

- Method: `PATCH`
- URL: `/api/notifications/bulk`
- Headers:
  - `Authorization: Bearer <token>`
  - `Content-Type: application/json`

#### Request JSON

```json
{
  "notificationIds": ["string"],
  "action": "markRead|markUnread|delete"
}
```

#### Response JSON

```json
{
  "updated": 12,
  "failedIds": []
}
```

---

## JSON schema definitions

### Notification object

```json
{
  "notificationId": "string",
  "userId": "string",
  "type": "string",
  "title": "string",
  "message": "string",
  "metadata": {
    "source": "string",
    "linkId": "string"
  },
  "priority": "low|medium|high",
  "url": "string",
  "isRead": false,
  "createdAt": "string",
  "readAt": "string|null"
}
```

### Error response

```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": ["string"]
  }
}
```

---

## Real-time notification mechanism

The notification system should deliver updates instantly while users are logged in. The recommended mechanism is WebSocket for live push, with server-sent events (SSE) as a fallback when WebSocket is unavailable.

### WebSocket flow

- Client opens a connection to `/ws/notifications`.
- Client sends `Authorization: Bearer <token>`.
- Server validates the token and subscribes the user to their notification stream.
- When a notification is created, updated, or deleted, the server pushes an event.

#### Notification created event

```json
{
  "event": "notification.created",
  "data": {
    "notificationId": "string",
    "type": "string",
    "title": "string",
    "message": "string",
    "url": "string",
    "priority": "medium",
    "isRead": false,
    "createdAt": "2026-05-30T14:00:00Z"
  }
}
```

#### Notification updated event

```json
{
  "event": "notification.updated",
  "data": {
    "notificationId": "string",
    "isRead": true,
    "readAt": "2026-05-30T14:05:00Z"
  }
}
```

### SSE fallback

- Endpoint: `GET /api/notifications/stream`
- Header: `Authorization: Bearer <token>`
- Response type: `text/event-stream`

SSE is a simpler fallback for clients that cannot use WebSocket.

# Stage 2

Build storage for the notification API designed above. Choose persistent storage, explain the choice, define the schema, and describe how to manage growth as data volume increases.

## Recommended persistent storage

Preferred DB: PostgreSQL

### Why PostgreSQL

- Strong ACID guarantees for notification state.
- Efficient indexing for user-specific notification lists.
- JSONB support for optional metadata.
- Scalability with partitioning, archiving, and read replicas.

## Database schema

### Table: `notifications`

- `id` UUID PRIMARY KEY
- `user_id` UUID NOT NULL
- `type` VARCHAR(64) NOT NULL
- `title` TEXT NOT NULL
- `message` TEXT NOT NULL
- `metadata` JSONB NULL
- `priority` VARCHAR(16) NOT NULL DEFAULT 'medium'
- `url` TEXT NULL
- `is_read` BOOLEAN NOT NULL DEFAULT false
- `created_at` TIMESTAMPTZ NOT NULL DEFAULT now()
- `read_at` TIMESTAMPTZ NULL
- `deleted_at` TIMESTAMPTZ NULL

### Recommended indexes

- `CREATE INDEX idx_notifications_user_id ON notifications(user_id);`
- `CREATE INDEX idx_notifications_user_id_status ON notifications(user_id, is_read);`
- `CREATE INDEX idx_notifications_user_id_created_at ON notifications(user_id, created_at DESC);`

## Growth issues and solutions

### Data volume growth

Large notification volumes make queries slower and storage larger. Use partitioning by `created_at` or by user cohorts to keep active data separated from older records.

### High write volume

If notifications are generated quickly, smoothing writes with batching or a queue helps avoid database contention.

### Heavy read traffic

Cache unread counts and recent notifications in Redis, and use read replicas for read-heavy list retrieval while keeping writes on the primary database.

### Retention and cleanup

Apply a retention policy, for example 90 days of active notifications, then archive or purge older records. Soft deletes with `deleted_at` preserve history without cluttering active results.

## SQL queries

### Insert notification

```sql
INSERT INTO notifications (
  id,
  user_id,
  type,
  title,
  message,
  metadata,
  priority,
  url,
  is_read,
  created_at
) VALUES (
  gen_random_uuid(),
  $1,
  $2,
  $3,
  $4,
  $5,
  $6,
  $7,
  false,
  now()
)
RETURNING id;
```

### Get paginated notifications for a user

```sql
SELECT id,
       type,
       title,
       message,
       metadata,
       priority,
       url,
       is_read,
       created_at,
       read_at
FROM notifications
WHERE user_id = $1
  AND deleted_at IS NULL
  AND ($2::text IS NULL OR
       ($2 = 'read' AND is_read = true) OR
       ($2 = 'unread' AND is_read = false))
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;
```

### Count unread notifications

```sql
SELECT COUNT(*)
FROM notifications
WHERE user_id = $1
  AND is_read = false
  AND deleted_at IS NULL;
```

### Mark notification as read

```sql
UPDATE notifications
SET is_read = true,
    read_at = now()
WHERE id = $1
  AND user_id = $2
  AND deleted_at IS NULL;
```

### Mark notification as unread

```sql
UPDATE notifications
SET is_read = false,
    read_at = NULL
WHERE id = $1
  AND user_id = $2
  AND deleted_at IS NULL;
```

### Soft delete notification

```sql
UPDATE notifications
SET deleted_at = now()
WHERE id = $1
  AND user_id = $2;
```

### Bulk update notifications

```sql
UPDATE notifications
SET is_read = CASE WHEN $2 = 'markRead' THEN true
                   WHEN $2 = 'markUnread' THEN false
                   ELSE is_read END,
    read_at = CASE WHEN $2 = 'markRead' THEN now()
                   WHEN $2 = 'markUnread' THEN NULL
                   ELSE read_at END,
    deleted_at = CASE WHEN $2 = 'delete' THEN now()
                       ELSE deleted_at END
WHERE id = ANY($1)
  AND user_id = $3
  AND deleted_at IS NULL;
```

## Summary

This file contains Stage 1 and Stage 2 in one document, matching the assignment instructions. Stage 1 defines the REST API contract and real-time delivery mechanism. Stage 2 defines the storage choice, schema, scaling strategy, and SQL queries for the same notification design.
# Stage 3

The query shown is functionally correct for fetching unread notifications for a single student, but it is not efficient at scale.

```sql
SELECT * FROM notifications
WHERE studentID = 1042
  AND isRead = false
ORDER BY createdAt ASC;
```

### Why this is slow

- If there is no index on `studentID` and `isRead`, the database may scan the entire `notifications` table.
- With 5,000,000 rows and 50,000 students, even a partial scan can be very expensive.
- Sorting by `createdAt` adds extra work unless the index can also support that order.
- `SELECT *` reads all columns, which increases I/O cost when only a subset of fields is needed.

### What to change

The best improvement is a composite index that matches the filter and sort pattern:

```sql
CREATE INDEX idx_notifications_student_read_created
ON notifications(studentID, isRead, createdAt);
```

This index allows the database to:
- quickly locate rows for the given student,
- filter by unread status,
- return rows already ordered by creation time.

### Likely computation cost

- Without a suitable index: a full table scan over 5,000,000 rows, followed by an expensive sort.
- With the composite index: an index scan over only the rows for that student and status, which is much cheaper.

### Is adding indexes on every column safe?

No. Adding indexes on every column is not good advice.

- Each index consumes disk space.
- Every insert, update, or delete becomes slower because all affected indexes must be maintained.
- Most queries only need a few targeted indexes.

Indexes should be chosen for common filter and sort patterns, not added blindly.

### Query for placement notifications in the last 7 days

Assuming `notificationType` stores values like `Placement` and the table is keyed by `studentID`, the query should be:

```sql
SELECT DISTINCT studentID
FROM notifications
WHERE notificationType = 'Placement'
  AND createdAt >= now() - interval '7 days';
```

If you need student details from a separate `students` table, use:

```sql
SELECT DISTINCT s.studentID, s.name
FROM notifications n
JOIN students s ON n.studentID = s.studentID
WHERE n.notificationType = 'Placement'
  AND n.createdAt >= now() - interval '7 days';
```

# Stage 4

Notifications are being fetched on each page load for every student, and the database is becoming overwhelmed. This is a sign that the system needs a caching and delivery strategy rather than fresh DB queries on every request.

## Recommended solution

Use a combination of caching and event-driven updates:

- Cache unread counts and recent notifications in Redis.
- Load only the latest page of notifications on page render.
- Use real-time push (WebSocket or SSE) to deliver new notifications instead of polling the database repeatedly.
- Precompute or update unread counts when notifications change.

## How this improves performance

- Reduces repeated database reads for the same student.
- Limits heavy queries to infrequent cache refreshes or writes.
- Lets the database focus on writes and indexing, while Redis serves hot data quickly.

## Alternatives and tradeoffs

### 1. Server-side caching

- Pros: fast response, fewer DB hits.
- Cons: cache invalidation is harder; stale data if updates are not pushed correctly.

### 2. Read replicas

- Pros: spreads read load across replicas.
- Cons: eventual consistency can cause slightly stale notification lists; extra operational cost.

### 3. Pagination and lazy loading

- Pros: avoids loading all notifications at once.
- Cons: still requires DB reads for each page unless combined with caching.

### 4. Materialized views or summary tables

- Pros: fast pre-aggregated results for common queries like unread count.
- Cons: requires refresh logic and adds write complexity.

### 5. Push-based updates

- Pros: users only get new notifications when needed, reducing repeated database polling.
- Cons: more implementation work and connection management complexity.

## Recommended strategy

A practical approach is:

1. Keep the main notification table in PostgreSQL.
2. Cache unread count and recent notification summaries in Redis.
3. Use a small query to populate cache on first access.
4. Update cache incrementally when a notification is created, read, or deleted.
5. Deliver new notifications over WebSocket/SSE so the UI stays current without refreshing.

This balance reduces database load while keeping the experience responsive.
# Stage 5

The current approach is too fragile for 50,000 students because it executes email delivery, database writes, and app pushes sequentially for each student.

```python
function notify_all(student_ids: array, message: string):
  for student_id in student_ids:
    send_email(student_id, message)
    save_to_db(student_id, message)
    push_to_app(student_id, message)
```

### Observed shortcomings

- `send_email` failures can interrupt the whole batch.
- The loop is slow because it waits for every email and push call.
- Writing to the database and sending notifications together makes recovery harder.
- The implementation does not retry failed deliveries, so transient errors cause lost notifications.

### Redesigned approach

Use an asynchronous, queued workflow:

- Accept the bulk request and enqueue one notification task per student.
- Persist the notification record before or during task processing.
- Process email delivery and app delivery in separate workers.
- Track delivery outcome and retry failures from the queue.

### Why this is better

- It is more reliable: failures are isolated and can be retried.
- It is faster for the request flow: the API returns once tasks are queued.
- It is more scalable: workers can be scaled independently for email and app delivery.
- It is more observable: delivery status can be tracked per student and per channel.

### Example revised pseudocode

```python
function notify_all(student_ids: array, message: string):
  for student_id in student_ids:
    task = {
      "studentId": student_id,
      "message": message,
      "channels": ["email", "app"]
    }
    enqueue(task)
```

Worker behavior:

```python
def process_notification_task(task):
  persist_notification(task.studentId, task.message)

  if "email" in task.channels:
    try:
      send_email(task.studentId, task.message)
    except Exception:
      retry_email(task.studentId, task.message)

  if "app" in task.channels:
    try:
      push_to_app(task.studentId, task.message)
    except Exception:
      retry_push(task.studentId, task.message)
```

# Stage 6

The priority inbox should surface the top 10 notifications using a ranked mix of importance and recency.

## Recommended priority strategy

- `Placement` notifications are highest priority.
- `Result` notifications are next.
- `Event` notifications are lower priority.
- Newer notifications should appear before older ones within the same priority bucket.

## Implementation details

- Fetch notifications from the given evaluation API.
- Assign weights to notification types: `Placement` > `Result` > `Event`.
- Sort notifications by `(priority weight, createdAt)` descending.
- Return the top 10.

## Supporting code

A functioning Python script has been added at `stage6_priority_notifications.py`.

### How it works

1. Fetches notifications from `http://4.224.186.213/evaluation-service/notifications`.
2. Parses each notification timestamp, including fields named `Timestamp`.
3. Scores each notification by type, including API fields named `Type`.
4. Sorts by score and recency.
5. Prints the top 10 notifications.

### Running the script

Install the dependency:

```bash
pip install requests
```

Then run:

```bash
python stage6_priority_notifications.py
```

If the API requires authentication in the future, the script can be extended with headers.

### Priority weights used

- `Placement`: 100
- `Result`: 50
- `Event`: 10

### Notes

- The code is actual Python, not pseudo-code.
- It can be run locally once `requests` is installed.
- It is designed to keep the top 10 list efficient even as new notifications arrive.

# Stage 7

The final stage is a frontend implementation that consumes the provided notification API, displays all notifications, and exposes a top-priority inbox.

## Frontend implementation

- Built as a React + Vite + TypeScript application in `notification_app`.
- Uses Material UI for layout, form controls, tables, and visual feedback.
- Fetches notifications from `http://4.224.186.213/evaluation-service/notifications`.
- Supports query parameters: `page`, `limit`, and `notification_type`.
- Displays an "All Notifications" table and a "Top Priority" table.
- Applies a priority ranking that weights `Placement`, `Result`, and `Event` notifications and sorts by recency.

## Key features

- Type filtering with the help of a selectable dropdown.
- Pagination controls and limit selection.
- Real-time-friendly design with refresh controls.
- A top-10 priority view that highlights the most important notifications.

## Files added

- `notification_app/src/App.tsx`
- `notification_app/src/main.tsx`
- `notification_app/src/styles.css`
- `notification_app/package.json`
- `notification_app/tsconfig.json`
- `notification_app/tsconfig.node.json`
- `notification_app/vite.config.ts`
- `notification_app/index.html`

## Running the frontend

From `notification_app`:

```bash
npm install
npm run dev
```

Then open `http://localhost:5173` in a browser.
