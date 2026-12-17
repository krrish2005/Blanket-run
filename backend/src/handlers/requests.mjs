import { jsonResponse, parseJsonBody, withHandler } from "../lib/http.mjs";
import { getRepository } from "../lib/repository.mjs";
import { BlanketRunService } from "../services/blanketRunService.mjs";

export const listRequests = withHandler(async (event) => {
  const status = event?.queryStringParameters?.status;
  const service = new BlanketRunService(getRepository());
  const data = await service.listRequests(status);
  return jsonResponse(200, data);
});

export const createRequest = withHandler(async (event) => {
  const body = parseJsonBody(event);
  const service = new BlanketRunService(getRepository());
  const data = await service.createRequest(body);
  return jsonResponse(201, data);
});

export const reviewRequest = withHandler(async (event) => {
  const requestId = event?.pathParameters?.requestId;
  const body = parseJsonBody(event);
  const service = new BlanketRunService(getRepository());
  const data = await service.reviewRequest(requestId, body);
  return jsonResponse(200, data);
});
