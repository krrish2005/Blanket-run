import { jsonResponse, parseJsonBody, withHandler } from "../lib/http.mjs";
import { getRepository } from "../lib/repository.mjs";
import { BlanketRunService } from "../services/blanketRunService.mjs";

export const listDeliveries = withHandler(async (event) => {
  const status = event?.queryStringParameters?.status;
  const service = new BlanketRunService(getRepository());
  const data = await service.listDeliveries(status);
  return jsonResponse(200, data);
});

export const claimDelivery = withHandler(async (event) => {
  const deliveryId = event?.pathParameters?.deliveryId;
  const body = parseJsonBody(event);
  const service = new BlanketRunService(getRepository());
  const data = await service.claimDelivery(deliveryId, body);
  return jsonResponse(200, data);
});

export const updateDeliveryStatus = withHandler(async (event) => {
  const deliveryId = event?.pathParameters?.deliveryId;
  const body = parseJsonBody(event);
  const service = new BlanketRunService(getRepository());
  const data = await service.updateDeliveryStatus(deliveryId, body);
  return jsonResponse(200, data);
});
