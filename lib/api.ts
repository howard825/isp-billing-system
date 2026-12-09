export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:1983";

export async function apiFetch(path: string, options?: RequestInit) {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  return res.json();
}