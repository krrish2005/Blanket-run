import { getStorageMode, getTableNames } from "../lib/dynamo-client.mjs";
import { jsonResponse, withHandler } from "../lib/http.mjs";

export const handler = withHandler(async () => {
  const storageMode = getStorageMode();
  return jsonResponse(200, {
    status: "ok",
    service: "blanket-run-api",
    storageMode,
    isAwsConnected: storageMode === "dynamodb" && Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.AWS_ACCESS_KEY_ID || process.env.DYNAMODB_ENDPOINT),
    tables: storageMode === "dynamodb" ? getTableNames() : null,
    timestamp: new Date().toISOString()
  });
});
