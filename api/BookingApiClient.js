export class BaseApiClient {
  constructor(request) {
    this.request = request;
  }
  async sendRequest(method, url, options = {}) {
    const start = performance.now();
    const response = await this.request.fetch(url, { method, ...options });
    const durationMs = Math.round(performance.now() - start);
    console.log(
      `[API] ${method.toUpperCase()} ${url} -> ${response.status()} (${durationMs}ms)`,
    );

    if (!response.ok()) {
      const errBody = await response.text();
      console.error(`[API ERROR] ${method.toUpperCase()} ${url}: ${errBody}`);
    } 
      return response;
    
  }
}
