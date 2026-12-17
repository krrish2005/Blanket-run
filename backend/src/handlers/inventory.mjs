import { jsonResponse, parseJsonBody, withHandler } from "../lib/http.mjs";
import { getRepository } from "../lib/repository.mjs";
import { BlanketRunService } from "../services/blanketRunService.mjs";

export const getInventory = withHandler(async () => {
  const service = new BlanketRunService(getRepository());
  const data = await service.getInventory();
  return jsonResponse(200, data);
});

export const addInventory = withHandler(async (event) => {
  const body = parseJsonBody(event);
  const service = new BlanketRunService(getRepository());
  const data = await service.addInventory(body);
  return jsonResponse(200, data);
});
