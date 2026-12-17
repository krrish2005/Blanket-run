# Blanket Run

**Winter Relief NGO Coordination Platform** — built for **WeMakeDevs AWS Winter Hacks 2026**.

Blanket Run helps NGOs manage donated blanket inventory, review urgent shelter requests, and coordinate volunteer deliveries with atomic claim protection so two volunteers never claim the same delivery run.

---

## Architecture

```
+-----------------------+        HTTPS (REST)        +-------------------------+
|  React + Vite UI      | -------------------------> |  Amazon API Gateway     |
|  (AWS Amplify Hosting)|                            |  (CORS + REST Routes)   |
+-----------------------+                            +-----------+-------------+
                                                                 |
                                                                 v
                                                     +-------------------------+
                                                     |  AWS Lambda (Node 22.x) |
                                                     |  AWS SDK v3             |
                                                     +-----------+-------------+
                                                                 |
                                      +--------------------------+--------------------------+
                                      |                          |                          |
                                      v                          v                          v
                           +--------------------+    +--------------------+    +--------------------+
                           | InventoryTable     |    | RequestsTable      |    | DeliveriesTable    |
                           | PK: itemId         |    | PK: requestId      |    | PK: deliveryId     |
                           |                    |    | GSI: StatusCreated |    | GSI: StatusCreated |
                           +--------------------+    +--------------------+    +--------------------+
```

### DynamoDB Access Patterns & Concurrency Safety

1. **Inventory (`BlanketRun-<stage>-Inventory`)**
   - `PK: itemId` (`FLEECE`, `WOOL`, `EMERGENCY_FOIL`, `QUILT`)
   - `addInventory`: Atomic `ADD` / `if_not_exists` update on `quantityAvailable`.
2. **Shelter Requests (`BlanketRun-<stage>-Requests`)**
   - `PK: requestId`
   - `GSI: StatusCreatedAtIndex` (`status` HASH, `createdAt` RANGE) for fast `PENDING` / `APPROVED` / `REJECTED` filtering.
   - `approveRequest`: Uses `TransactWriteCommand` across all 3 tables:
     - Updates request `PENDING -> APPROVED` (fails if already reviewed).
     - Decrements `quantityAvailable` and increments `quantityAllocated` on `InventoryTable` with `ConditionExpression: "attribute_exists(itemId) AND quantityAvailable >= :qty"`.
     - Inserts a new `AVAILABLE` delivery record into `DeliveriesTable`.
3. **Volunteer Deliveries (`BlanketRun-<stage>-Deliveries`)**
   - `PK: deliveryId`
   - `GSI: StatusCreatedAtIndex` (`status` HASH, `createdAt` RANGE).
   - `claimDelivery`: Uses an atomic DynamoDB `UpdateCommand` with:
     ```
     ConditionExpression: "attribute_exists(deliveryId) AND #status = :available AND attribute_not_exists(volunteerId)"
     ```
     If two volunteers submit claims simultaneously, the second request triggers `ConditionalCheckFailedException` and returns `409 Conflict`.
   - `updateDeliveryStatus`: Enforces strict state machine transitions (`ASSIGNED -> PICKED_UP -> DELIVERED`) with conditional status checks; completing `DELIVERED` atomically shifts blanket count from `quantityAllocated` to `quantityDelivered`.

---

## Project Structure

```
Blanket Run/
├── amplify.yml                        # AWS Amplify build configuration for frontend/
├── .env.example                       # Reference environment variables (no secrets)
├── .gitignore
├── docs/
│   └── API.md                         # Endpoint specs and sample payloads
├── infrastructure/
│   ├── template.yaml                  # AWS SAM template (API Gateway, Lambdas, DynamoDB, IAM, CORS)
│   └── samconfig.toml.example         # Example SAM deploy configuration
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── config/constants.mjs       # Blanket catalog, urgency levels, statuses, transitions
│   │   ├── handlers/                  # AWS Lambda handlers (health, dashboard, inventory, requests, deliveries)
│   │   ├── lib/
│   │   │   ├── dynamo-client.mjs      # AWS SDK v3 DynamoDBDocumentClient factory
│   │   │   ├── http.mjs               # API Gateway response helpers, CORS, error mapping
│   │   │   ├── memory-store.mjs       # In-memory store with DynamoDB-equivalent conditional checks
│   │   │   ├── repository.mjs         # DynamoDBRepository + MemoryRepository selector
│   │   │   └── validation.mjs         # Strict input & status transition validators
│   │   ├── services/blanketRunService.mjs
│   │   └── local-server.mjs           # Local HTTP server invoking the real Lambda handlers
│   └── tests/
│       └── blanketRunService.test.mjs # Node test suite (including concurrent claim race test)
└── frontend/
    ├── package.json
    ├── .env.example
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── constants.js
        ├── main.jsx
        ├── services/
        │   ├── apiClient.js           # Real API client (never silently falls back to demo data)
        │   └── demoClient.js          # Explicit Browser Demo Mode client when VITE_API_BASE_URL is unset
        ├── styles/theme.css
        └── components/
            ├── OverviewPanel.jsx
            ├── InventoryPanel.jsx
            ├── RequestsPanel.jsx
            └── DeliveriesPanel.jsx
```

---

## Local Development Setup (Windows PowerShell)

**Prerequisites:** Node.js `22.x` or newer (tested on Node `24.14.1` / npm `11.11.0`).

### 1. Install Dependencies

```powershell
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

### 2. Run Backend Tests

```powershell
cd backend
npm test
```

### 3. Run Locally (Recommended: Local Lambda API Server + Frontend)

Open **Terminal 1** (Local Lambda API Server using in-memory store — clearly labeled as NOT AWS):

```powershell
cd backend
npm run dev
```

Open **Terminal 2** (React + Vite Frontend):

```powershell
cd frontend
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser.
The top banner will clearly state:
`LOCAL API MODE — Connected to local Lambda server (http://localhost:4000) using in-memory simulation (NOT AWS DynamoDB)`.

### Alternative: Browser-Only Demo Mode (No Backend Running)

If `frontend/.env` does **not** exist (or `VITE_API_BASE_URL` is blank), the frontend automatically starts in **LOCAL DEMO MODE (Browser In-Memory)** using `localStorage` with a prominent amber warning banner and a **Reset Demo Data** button.

> **Safety Rule:** If `VITE_API_BASE_URL` *is* set and the server is unreachable, the UI shows an explicit `API DISCONNECTED` error and **never** silently substitutes fake demo data.

---

## AWS Deployment Guide (Not Yet Deployed)

When you are ready to deploy to your AWS account:

### Prerequisites
- [AWS CLI](https://aws.amazon.com/cli/) configured (`aws configure`)
- [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) installed
- An AWS account with permissions for CloudFormation, Lambda, API Gateway, DynamoDB, IAM, and S3

### Deploy Backend with AWS SAM

```powershell
cd infrastructure
sam validate --template template.yaml
sam build --template template.yaml
sam deploy --guided
```

Copy the `ApiBaseUrl` output value from the SAM deploy summary (e.g., `https://abc123.execute-api.us-east-1.amazonaws.com/dev`).

### Deploy Frontend with AWS Amplify

1. Push this repository to GitHub / GitLab / CodeCommit.
2. In **AWS Amplify Console**, click **Create new app** → connect your repository.
3. Amplify automatically detects `amplify.yml` (`appRoot: frontend`).
4. Under **Environment variables**, add:
   - `VITE_API_BASE_URL` = `<your ApiBaseUrl from SAM output>`
5. Trigger a build and verify the top banner in the deployed app displays **`LIVE AWS MODE`**.

---

## Remaining Steps Required Before Real AWS Deployment

1. Configure local AWS CLI credentials (`aws configure`) and verify target AWS region (`us-east-1` or your preferred region).
2. Install AWS SAM CLI and run `sam validate` / `sam build` / `sam deploy --guided` from `infrastructure/`.
3. Seed initial blanket inventory items via `POST /inventory` (or the Inventory UI tab) after deploying DynamoDB tables, since new DynamoDB tables start empty.
4. Restrict CORS in `infrastructure/template.yaml` (`AllowedOrigin` & `AllowedOriginEnv` parameters) from `*` to your Amplify app URL once your Amplify domain is provisioned.
5. (Optional post-hackathon) Add Amazon Cognito authentication on API Gateway routes so NGO coordinators and volunteers have separate authenticated roles.
