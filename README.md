# Kestrel Home Services: Local Business Service Portal

A responsive portal where customers browse services, submit enquiries and track request status.
**Stack:** HTML/CSS/vanilla JS · Node.js + Express · MongoDB (Mongoose) · Git

## Stakeholder, decision and success metrics
- **Primary stakeholder:** the service company's operations coordinator.
- **Decision enabled:** which enquiries to review and schedule first, and where customers are waiting.
- **Success metrics:** enquiry form completed in under 2 minutes; 100% of invalid inputs blocked with a clear message; a reference can be tracked from any device; no customer contact data exposed by the tracking endpoint.

## Architecture
```
Browser (public/index.html)  --fetch-->  Express API (server.js, routes/)  --Mongoose-->  MongoDB
```
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/enquiries` | Validate and store an enquiry, returns a `KS-####` reference |
| GET | `/api/enquiries/:ref` | Public tracking (first name, service, status only) |
| PATCH | `/api/enquiries/:ref/status` | Staff update, needs `x-api-key` header |
| GET | `/api/health` | Server and database check |

Validation runs twice: in the browser for fast feedback, and on the server because the browser can't be trusted.

## Run it
1. Install Node 18+ and MongoDB (or create a free MongoDB Atlas cluster).
   Quick local MongoDB: `docker run -d -p 27017:27017 --name mongo mongo:7`
2. `npm install`
3. Copy `.env.example` to `.env` and set `MONGODB_URI` and `ADMIN_KEY`.
4. `npm start`, then open http://localhost:3000
5. Track the seeded demo reference `KS-1042`.

Staff status update example:
```
curl -X PATCH http://localhost:3000/api/enquiries/KS-1234/status \
  -H "Content-Type: application/json" -H "x-api-key: YOUR_ADMIN_KEY" -d '{"status":2}'
```
Set `SIMULATE_PROGRESS=false` in `.env` once staff update statuses for real.

## Validation evidence
With the server running, `npm test` runs 10 API tests: health, create and track, privacy of tracking output, bad phone, past date, short message, unknown service, NoSQL operator injection, unknown reference, malformed reference and unauthorised status update. Save the terminal output and screenshots in an `evidence/` folder (dated) for your submission.

## Security and privacy decisions
- Only plain strings are accepted, so objects like `{"$gt":""}` are rejected (NoSQL injection).
- References are matched against a strict pattern before any database query.
- Tracking returns first name only, never phone or email.
- Helmet security headers, JSON body limit (10 KB), rate limits (20 enquiries per 15 min, 120 API calls per min per IP).
- Staff key compared in constant time; `.env` is git-ignored.
- Browser `localStorage` holds only your own recent reference numbers.

## Limitations and next steps
- References are 4 digits (about 9,000 values): fine for a demo, switch to longer random IDs at scale.
- Staff update is a single shared key. Next: real staff login (JWT or sessions) and an admin dashboard.
- No email or SMS notifications yet. Next: send confirmation and status updates.
- Status polling every 5 seconds. For 10x users, use longer intervals or WebSockets, add an index on `ref` (already unique), and cache hot reads.
- Deploy: Render or Railway for the app, MongoDB Atlas for the database.
