import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  console.log('throwIfResNotOk checking response:', { ok: res.ok, status: res.status, statusText: res.statusText });
  
  if (!res.ok) {
    let text: string;
    try {
      text = await res.text();
    } catch (error) {
      text = res.statusText || 'Unknown error';
    }
    
    console.log('throwIfResNotOk text response:', text);
    
    // Handle specific error cases with user-friendly messages
    if (res.status === 403 && text.includes("Admin role required")) {
      const error = new Error("Access denied. You don't have permission to perform this action.");
      console.error('throwIfResNotOk error (403):', error);
      throw error;
    }
    
    if (res.status === 401) {
      const error = new Error("Authentication required. Please log in again.");
      console.error('throwIfResNotOk error (401):', error);
      throw error;
    }
    
    // Try to parse JSON error message
    try {
      const errorData = JSON.parse(text);
      const error = new Error(errorData.message || `Error ${res.status}: ${text}`);
      console.error('throwIfResNotOk error (parsed JSON):', error);
      throw error;
    } catch {
      const error = new Error(`Error ${res.status}: ${text}`);
      console.error('throwIfResNotOk error (text):', error);
      throw error;
    }
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  console.log('apiRequest called:', { method, url, data });
  
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  console.log('apiRequest response:', { 
    status: res.status, 
    statusText: res.statusText, 
    ok: res.ok,
    url: res.url,
    headers: Object.fromEntries(res.headers.entries())
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
