import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

let cachedDocClient = null;

export function getTableNames() {
  return {
    inventoryTable: process.env.INVENTORY_TABLE || "BlanketRunInventory",
    requestsTable: process.env.REQUESTS_TABLE || "BlanketRunRequests",
    deliveriesTable: process.env.DELIVERIES_TABLE || "BlanketRunDeliveries"
  };
}

export function getStorageMode() {
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return "dynamodb";
  }
  return process.env.STORAGE_MODE === "dynamodb" ? "dynamodb" : "memory";
}

export function getDynamoDocumentClient() {
  if (cachedDocClient) {
    return cachedDocClient;
  }

  const clientConfig = {
    region: process.env.AWS_REGION || "us-east-1"
  };

  if (process.env.DYNAMODB_ENDPOINT) {
    clientConfig.endpoint = process.env.DYNAMODB_ENDPOINT;
    // Use static local credentials for DynamoDB Local so SAM Local works without real AWS credentials.
    clientConfig.credentials = {
      accessKeyId: "local",
      secretAccessKey: "local"
    };
  }

  const rawClient = new DynamoDBClient(clientConfig);
  cachedDocClient = DynamoDBDocumentClient.from(rawClient, {
    marshallOptions: {
      removeUndefinedValues: true,
      convertEmptyValues: false
    }
  });

  return cachedDocClient;
}
