# Blanket Run API Reference

Base URL:
- **Local Lambda Dev Server**: `http://localhost:4000`
- **AWS API Gateway (after SAM deploy)**: `https://<api-id>.execute-api.<region>.amazonaws.com/<stage>`

All responses are JSON and include CORS headers (`Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`).

---

## Error Format

```json
{
  "error": {
    "code": "DELIVERY_ALREADY_CLAIMED",
    "message": "Delivery 'del-2001' has already been claimed by Jordan Patel."
  }
}
```

Common HTTP status codes:
- `200` / `201`: Success
- `400`: `VALIDATION_ERROR` / `INVALID_JSON`
- `404`: `NOT_FOUND` / `ROUTE_NOT_FOUND`
- `409`: `DELIVERY_ALREADY_CLAIMED`, `INSUFFICIENT_INVENTORY`, `REQUEST_ALREADY_REVIEWED`, `INVALID_STATUS_TRANSITION`
- `500`: `INTERNAL_ERROR`

---

## 1. Health & Mode Check

### `GET /health`

**Response (`200 OK`)**
```json
{
  "status": "ok",
  "service": "blanket-run-api",
  "storageMode": "memory",
  "isAwsConnected": false,
  "tables": null,
  "timestamp": "2026-12-17T18:50:00.000Z"
}
```

---

## 2. Dashboard Statistics

### `GET /dashboard/stats`

**Response (`200 OK`)**
```json
{
  "inventory": {
    "availableBlankets": 465,
    "allocatedBlankets": 100,
    "deliveredBlankets": 255
  },
  "requests": {
    "total": 5,
    "pending": 2,
    "approved": 3,
    "rejected": 0,
    "criticalPending": 1,
    "pendingBlanketsNeeded": 55
  },
  "deliveries": {
    "total": 3,
    "availableToClaim": 1,
    "assigned": 1,
    "pickedUp": 1,
    "delivered": 0,
    "activeInProgress": 2
  },
  "generatedAt": "2026-12-17T18:50:00.000Z"
}
```

---

## 3. Inventory

### `GET /inventory`

**Response (`200 OK`)**
```json
{
  "items": [
    {
      "itemId": "FLEECE",
      "blanketType": "Thermal Fleece",
      "description": "Lightweight, quick-dry thermal fleece blankets for indoor & shelter beds",
      "quantityAvailable": 145,
      "quantityAllocated": 45,
      "quantityDelivered": 80,
      "lastDonor": "Northside Community Drive",
      "storageHub": "Central Winter Hub",
      "createdAt": "2026-12-17T08:50:00.000Z",
      "updatedAt": "2026-12-17T18:25:00.000Z"
    }
  ],
  "summary": {
    "totalAvailable": 465,
    "totalAllocated": 100,
    "totalDelivered": 255
  }
}
```

### `POST /inventory`

Valid `itemId` values: `FLEECE`, `WOOL`, `EMERGENCY_FOIL`, `QUILT`.

**Request Body**
```json
{
  "itemId": "WOOL",
  "quantity": 40,
  "donorSource": "Northside Rotary Club",
  "storageHub": "Central Winter Hub",
  "notes": "2 sealed boxes of wool blankets"
}
```

**Response (`200 OK`)**
```json
{
  "item": {
    "itemId": "WOOL",
    "blanketType": "Heavy Wool",
    "quantityAvailable": 112,
    "quantityAllocated": 30,
    "quantityDelivered": 40,
    "lastDonor": "Northside Rotary Club",
    "storageHub": "Central Winter Hub",
    "lastNotes": "2 sealed boxes of wool blankets",
    "updatedAt": "2026-12-17T18:52:00.000Z"
  }
}
```

---

## 4. Shelter Requests

### `GET /requests?status=PENDING`

Optional `status` query parameter: `PENDING`, `APPROVED`, `REJECTED`.

**Response (`200 OK`)**
```json
{
  "items": [
    {
      "requestId": "req-1001",
      "shelterName": "Harborview Night Shelter",
      "location": "412 Pier Ave, North District",
      "contactName": "Maya Lin",
      "contactPhone": "555-0142",
      "itemId": "WOOL",
      "blanketType": "Heavy Wool",
      "quantityRequested": 35,
      "urgency": "CRITICAL",
      "status": "PENDING",
      "notes": "Heating unit partial outage on 2nd floor.",
      "deliveryId": null,
      "createdAt": "2026-12-17T18:32:00.000Z"
    }
  ]
}
```

### `POST /requests`

Valid `urgency` values: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`.

**Request Body**
```json
{
  "shelterName": "Riverfront Warming Shelter",
  "location": "77 River Rd, East District",
  "itemId": "FLEECE",
  "quantityRequested": 30,
  "urgency": "HIGH",
  "contactName": "Tariq Hassan",
  "contactPhone": "555-0190",
  "notes": "Need delivery before 9 PM."
}
```

**Response (`201 Created`)**
```json
{
  "item": {
    "requestId": "req-a1b2c3d4",
    "shelterName": "Riverfront Warming Shelter",
    "location": "77 River Rd, East District",
    "itemId": "FLEECE",
    "blanketType": "Thermal Fleece",
    "quantityRequested": 30,
    "urgency": "HIGH",
    "status": "PENDING",
    "deliveryId": null,
    "createdAt": "2026-12-17T18:55:00.000Z"
  }
}
```

### `POST /requests/{requestId}/review`

Approving runs an atomic DynamoDB `TransactWriteCommand` that:
1. Marks the request `APPROVED` (only if still `PENDING`).
2. Decrements `quantityAvailable` and increments `quantityAllocated` on `InventoryTable` (only if `quantityAvailable >= quantityRequested`).
3. Creates a new `AVAILABLE` delivery record in `DeliveriesTable`.

**Request Body**
```json
{
  "decision": "APPROVED",
  "reviewedBy": "Coordinator Sam",
  "reviewNotes": "Dispatched from Central Winter Hub"
}
```

**Response (`200 OK`)**
```json
{
  "request": {
    "requestId": "req-1001",
    "status": "APPROVED",
    "deliveryId": "del-9f8e7d6c",
    "reviewedBy": "Coordinator Sam",
    "reviewedAt": "2026-12-17T18:56:00.000Z"
  },
  "delivery": {
    "deliveryId": "del-9f8e7d6c",
    "requestId": "req-1001",
    "shelterName": "Harborview Night Shelter",
    "quantity": 35,
    "blanketType": "Heavy Wool",
    "status": "AVAILABLE"
  }
}
```

---

## 5. Volunteer Deliveries

### `GET /deliveries?status=AVAILABLE`

Optional `status` query parameter: `AVAILABLE`, `ASSIGNED`, `PICKED_UP`, `DELIVERED`.

### `POST /deliveries/{deliveryId}/claim`

Uses an atomic DynamoDB `UpdateCommand` with:
`ConditionExpression: "attribute_exists(deliveryId) AND #status = :available AND attribute_not_exists(volunteerId)"`

If two volunteers click **Claim Delivery** simultaneously, the second request receives **`409 Conflict`**.

**Request Body**
```json
{
  "volunteerName": "Alex Rivera",
  "volunteerPhone": "555-0155",
  "vehicleType": "SUV / Hatchback"
}
```

**Response (`200 OK`)**
```json
{
  "item": {
    "deliveryId": "del-2001",
    "status": "ASSIGNED",
    "volunteerId": "vol-alex-rivera",
    "volunteerName": "Alex Rivera",
    "volunteerPhone": "555-0155",
    "vehicleType": "SUV / Hatchback",
    "claimedAt": "2026-12-17T18:58:00.000Z"
  }
}
```

**Duplicate Claim Response (`409 Conflict`)**
```json
{
  "error": {
    "code": "DELIVERY_ALREADY_CLAIMED",
    "message": "Delivery 'del-2001' has already been claimed by Alex Rivera."
  }
}
```

### `PATCH /deliveries/{deliveryId}/status`

Valid transitions:
- `ASSIGNED` -> `PICKED_UP`
- `PICKED_UP` -> `DELIVERED` (atomically reconciles `quantityAllocated` -> `quantityDelivered` in `InventoryTable`)

**Request Body**
```json
{
  "status": "PICKED_UP",
  "notes": "Loaded at Central Winter Hub bay B"
}
```

**Response (`200 OK`)**
```json
{
  "item": {
    "deliveryId": "del-2001",
    "status": "PICKED_UP",
    "pickedUpAt": "2026-12-17T19:05:00.000Z"
  }
}
```
