/** Some P2P endpoints return HTTP 200 with a failed application envelope. */
export function requireP2PSuccess<T>(response: T): T {
  let body: any = (response as any)?.data ?? response;
  for (let depth = 0; body && typeof body === "object" && depth < 3; depth++) {
    if (body.success === false || Number(body.statusCode ?? body.status_code) >= 400) {
      const error = new Error(String(body.message || body.error || "P2P request failed"));
      Object.assign(error, { response: { status: body.statusCode, data: body } });
      throw error;
    }
    body = body.data;
  }
  return response;
}
