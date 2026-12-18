import { CreateTableCommand, DynamoDBClient, ListTablesCommand } from "@aws-sdk/client-dynamodb";

const endpoint = process.env.DYNAMODB_ENDPOINT || "http://localhost:8000";
const region = process.env.AWS_REGION || "us-east-1";

const client = new DynamoDBClient({
  region,
  endpoint,
  credentials: {
    accessKeyId: "local",
    secretAccessKey: "local"
  }
});

const TABLES = [
  {
    TableName: process.env.INVENTORY_TABLE || "InventoryTable",
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [{ AttributeName: "itemId", AttributeType: "S" }],
    KeySchema: [{ AttributeName: "itemId", KeyType: "HASH" }]
  },
  {
    TableName: process.env.REQUESTS_TABLE || "RequestsTable",
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [
      { AttributeName: "requestId", AttributeType: "S" },
      { AttributeName: "status", AttributeType: "S" },
      { AttributeName: "createdAt", AttributeType: "S" }
    ],
    KeySchema: [{ AttributeName: "requestId", KeyType: "HASH" }],
    GlobalSecondaryIndexes: [
      {
        IndexName: "StatusCreatedAtIndex",
        KeySchema: [
          { AttributeName: "status", KeyType: "HASH" },
          { AttributeName: "createdAt", KeyType: "RANGE" }
        ],
        Projection: { ProjectionType: "ALL" }
      }
    ]
  },
  {
    TableName: process.env.DELIVERIES_TABLE || "DeliveriesTable",
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [
      { AttributeName: "deliveryId", AttributeType: "S" },
      { AttributeName: "status", AttributeType: "S" },
      { AttributeName: "createdAt", AttributeType: "S" }
    ],
    KeySchema: [{ AttributeName: "deliveryId", KeyType: "HASH" }],
    GlobalSecondaryIndexes: [
      {
        IndexName: "StatusCreatedAtIndex",
        KeySchema: [
          { AttributeName: "status", KeyType: "HASH" },
          { AttributeName: "createdAt", KeyType: "RANGE" }
        ],
        Projection: { ProjectionType: "ALL" }
      }
    ]
  }
];

async function main() {
  const existing = await client.send(new ListTablesCommand({}));
  const existingNames = new Set(existing.TableNames || []);

  for (const tableDef of TABLES) {
    if (existingNames.has(tableDef.TableName)) {
      console.log(`Table already exists: ${tableDef.TableName}`);
      continue;
    }
    await client.send(new CreateTableCommand(tableDef));
    console.log(`Created local DynamoDB table: ${tableDef.TableName}`);
  }

  const after = await client.send(new ListTablesCommand({}));
  console.log("Active local DynamoDB tables:", (after.TableNames || []).join(", "));
}

main().catch((err) => {
  console.error("Failed to initialize local DynamoDB tables:", err.message);
  process.exitCode = 1;
});
