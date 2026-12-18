import { getStorageMode, getTableNames } from "../lib/dynamo-client.mjs";
import { jsonResponse, withHandler } from "../lib/http.mjs";

export const handler = withHandler(async () => {
  const storageMode = getStorageMode();
  const isLocalEndpoint = Boolean(process.env.DYNAMODB_ENDPOINT) || process.env.AWS_SAM_LOCAL === "true";
  return jsonResponse(200, {
    status: "ok",
    service: "blanket-run-api",
    storageMode: isLocalEndpoint ? "dynamodb-local" : storageMode,
    isAwsConnected:
      storageMode === "dynamodb" &&
      !isLocalEndpoint &&
      Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AWS_ACCESS_KEY_ID),
    dynamodbEndpoint: process.env.DYNAMODB_ENDPOINT || null,
    tables: storageMode === "dynamodb" ? getTableNames() : null,
    timestamp: new Date().toISOString()
  });
});
