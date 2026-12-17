import { jsonResponse, withHandler } from "../lib/http.mjs";
import { getRepository } from "../lib/repository.mjs";
import { BlanketRunService } from "../services/blanketRunService.mjs";

export const getDashboardStats = withHandler(async () => {
  const service = new BlanketRunService(getRepository());
  const data = await service.getDashboardStats();
  return jsonResponse(200, data);
});
