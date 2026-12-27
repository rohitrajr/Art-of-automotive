import {
  handleAuthHealth,
  methodNotAllowed,
  sendApiResult,
  type ServerlessRequest,
  type ServerlessResponse,
} from '../_lib/authService.js';

export default function handler(req: ServerlessRequest, res: ServerlessResponse): void {
  if (req.method !== 'GET') {
    methodNotAllowed(res, 'GET');
    return;
  }
  sendApiResult(res, handleAuthHealth());
}
