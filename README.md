# Provider Desk

A Next.js and PostgreSQL evaluation project for service enquiries and lead distribution.

## Run locally

Requirements are Node.js 20 or newer, npm and PostgreSQL 16 (or a compatible PostgreSQL version).

1. Copy `.env.example` to `.env`.
2. Start PostgreSQL with `docker compose up -d db`, or set `DATABASE_URL` to an existing database.
3. Run `npm install` and `npm run db:setup`.
4. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000).

The setup command creates the schema and seeds three services and eight providers. Running it again preserves existing records. The Compose volume persists database data across restarts.

## Pages

- `/request-service` accepts customer enquiries.
- `/dashboard` shows provider capacity and enquiry activity. It polls every five seconds. Search, service filtering and pagination are available.
- `/test-tools` generates one, ten or twenty concurrent enquiries, creates pending subscription payments and displays pending allocations and notification activity.

## Local payment and notification demonstrations

The local command records simulated outcomes. Replace the example IDs with IDs shown in the test tools.

```sh
npm run demo -- subscribe 1
npm run demo -- success 1 event-001
npm run demo -- success 1 event-001
npm run demo -- fail 2 event-002
npm run demo -- notify fail
npm run demo -- notify
npm run demo -- retry-allocation 12
```

The first success resets the provider's current quota usage. Repeating the same event returns the stored event without resetting usage again. A failed payment leaves quota unchanged. Notification processing uses a simulated delivery adapter and records attempts and failures. Retrying delivery leaves assignments unchanged.

## API

| Method | Path | Input or output |
| --- | --- | --- |
| POST | `/api/enquiries` | JSON with `customerName`, `mobile`, `city`, `serviceId`, `description`. Returns the lead ID and allocation status. |
| GET | `/api/dashboard` | Optional `search`, `service` and `page` query parameters. Returns providers and paginated enquiries. |
| POST | `/api/subscribe` | JSON with `providerId`. Creates a pending payment. |
| GET | `/api/overview` | Recent payments, pending allocations and unsent notifications. |

## Database and allocation

Services and providers are linked through a many-to-many table. Leads have a unique mobile and service pair. Assignments have a composite primary key and notifications reference their assignment. Payment events have a unique event ID.

Service 1 requires provider 1 and two rotating providers from 2, 3 and 4. Service 2 requires provider 5 and two rotating providers from 6, 7 and 8. Service 3 requires providers 1 and 4 and one rotating provider from 2, 3, 5, 6, 7 and 8.

Allocation runs inside a transaction with a PostgreSQL advisory lock shared by allocation and payment operations. The lock serializes quota and cursor changes across application instances. The cursor is stored per service. Inactive providers and providers without capacity are skipped. If a mandatory provider is unavailable or there are too few candidates, the lead remains pending with a reason and receives no assignments. Quota usage rolls over at the start of each UTC month. The provider quota is shared across services.

## Deployment

Use a managed PostgreSQL database and set `DATABASE_URL` in the hosting environment. Run `npm install`, `npm run db:setup`, then `npm run build` and `npm start`. A hosting platform that supports Next.js and a PostgreSQL connection can run the application. No live deployment or repository was created for this archive.

## Scope and verification

This is a local evaluation scaffold. The requested signed payment webhook and protected testing access are unimplemented. Payment outcomes are recorded through the local command only. The dashboard and test tools are publicly accessible within a running instance, so do not expose this scaffold to the internet or use real customer data. Notification delivery is simulated.

Dependency installation was blocked by network permissions in the build environment. The Next.js build and PostgreSQL integration tests could not be run here. To run the integration checks against a separate empty database, set `TEST_DATABASE_URL` and run `npm test`. The checks write test records to that database.
