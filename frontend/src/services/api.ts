const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// Token storage helpers
export const getAccessToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
};

export const getRefreshToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refresh_token");
};

export const setTokens = (accessToken: string, refreshToken: string) => {
  if (typeof window === "undefined") return;
  localStorage.setItem("access_token", accessToken);
  localStorage.setItem("refresh_token", refreshToken);
};

export const clearTokens = () => {
  if (typeof window === "undefined") return;
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
};

interface RequestOptions extends RequestInit {
  headers?: Record<string, string>;
}

// Global flag to prevent multiple overlapping refreshes
let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

const subscribeTokenRefresh = (cb: (token: string) => void) => {
  refreshSubscribers.push(cb);
};

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

/**
 * Custom fetch wrapper that handles auth, headers, and token refresh.
 */
export async function apiFetch(endpoint: string, options: RequestOptions = {}): Promise<any> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  
  // Set default content type
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  } as Record<string, string>;

  // Attach access token if present
  const accessToken = getAccessToken();
  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }

  const fetchOptions = {
    ...options,
    headers,
  };

  try {
    let response = await fetch(url, fetchOptions);

    // If unauthorized, attempt token refresh (except for login/register endpoints)
    if (response.status === 401 && !endpoint.includes("/login") && !endpoint.includes("/register")) {
      const refreshToken = getRefreshToken();
      
      // If we don't have a refresh token, log out immediately
      if (!refreshToken) {
        clearTokens();
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
        throw new Error("Session expired. Please log in again.");
      }

      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const refreshRes = await fetch(`${API_BASE_URL}/refresh-token`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });

          if (refreshRes.ok) {
            const data = await refreshRes.json();
            setTokens(data.access_token, data.refresh_token);
            onRefreshed(data.access_token);
          } else {
            // Refresh token is invalid/expired
            clearTokens();
            if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
              window.location.href = "/login";
            }
            throw new Error("Session expired. Please log in again.");
          }
        } catch (err) {
          clearTokens();
          throw err;
        } finally {
          isRefreshing = false;
        }
      }

      // Wait for the token refresh to complete
      const newAccessToken = await new Promise<string>((resolve) => {
        subscribeTokenRefresh((token) => resolve(token));
      });

      // Retry original request with new access token
      headers["Authorization"] = `Bearer ${newAccessToken}`;
      response = await fetch(url, fetchOptions);
    }

    if (response.status === 204) {
      return null;
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Something went wrong");
    }
    return data;
  } catch (error) {
    console.error(`API fetch error on ${endpoint}:`, error);
    throw error;
  }
}
