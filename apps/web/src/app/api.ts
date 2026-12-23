export type Studio = {
  style: string; duration: number; ratio: string; order: string[];
  narration: string; caption: string;
};
export type Project = { id: string; title: string; intent: string; studio: Studio };
export type Asset = { id: string; original_name: string; media_type: string };
export const base = "/api/v1/projects";

export async function request<T>(path: string, method = "GET", data?: object): Promise<T> {
  const form = data instanceof FormData;
  const response = await fetch(base + path, {
    method,
    headers: data && !form ? { "Content-Type": "application/json" } : {},
    body: form ? data : JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === "string" ? error.detail :
      response.status === 422 ? "请检查标题及文案长度" : "请求失败，请检查后端服务");
  }
  if (response.status === 204) return undefined as T;
  return path.endsWith("/export") ? response.blob() as Promise<T> : response.json();
}
