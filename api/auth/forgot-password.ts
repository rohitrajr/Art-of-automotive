import {
  getClientIpFromHeaders,
  handleAuthForgotPassword,
  methodNotAllowed,
  readJsonBody,
  sendApiResult,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../_lib/authService.js';

export default async function handler(req: ServerlessRequest, res: ServerlessResponse): Promise<void> {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST');
    return;
  }
  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    sendApiResult(res, parsed.result);
    return;
  }
  const ip = getClientIpFromHeaders(req.headers, req.socket?.remoteAddress);
  const result = await handleAuthForgotPassword(parsed.data, ip);
  sendApiResult(res, result);
}
