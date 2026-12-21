const API_BASE = "http://127.0.0.1:8000/api";

let refreshPromise = null;

function clearAuthentication() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user_role");
  localStorage.removeItem("user_profile");
}

async function refreshAccessToken() {
  const refresh = localStorage.getItem("refresh_token");

  if (!refresh) {
    throw new Error("No refresh token available.");
  }

  const response = await fetch(`${API_BASE}/accounts/token/refresh/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ refresh }),
  });

  const data = await response.json();

  if (!response.ok || !data.access) {
    throw new Error(
      data.detail || "Your session has expired. Please log in again.",
    );
  }

  localStorage.setItem("access_token", data.access);

  // SimpleJWT may return a rotated refresh token.
  if (data.refresh) {
    localStorage.setItem("refresh_token", data.refresh);
  }

  return data.access;
}

export async function apiFetch(endpoint, options = {}) {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE}${endpoint}`;

  const originalAccess = localStorage.getItem("access_token");

  const sendRequest = (token) => {
    const headers = new Headers(options.headers || {});

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    return fetch(url, {
      ...options,
      headers,
    });
  };

  let response = await sendRequest(originalAccess);

  if (response.status !== 401) {
    return response;
  }

  try {
    let newAccess;

    // Another request may already have refreshed the token.
    const latestAccess = localStorage.getItem("access_token");

    if (latestAccess && latestAccess !== originalAccess) {
      newAccess = latestAccess;
    } else {
      // Share one refresh operation across simultaneous requests.
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      newAccess = await refreshPromise;
    }

    // Retry the original request once.
    response = await sendRequest(newAccess);

    if (response.status === 401) {
      throw new Error("Your session has expired. Please log in again.");
    }

    return response;
  } catch (error) {
    clearAuthentication();

    if (window.location.pathname !== "/login") {
      window.location.assign("/login");
    }

    throw error;
  }
}
