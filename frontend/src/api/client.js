const BASE = `${import.meta.env.VITE_BACKEND_URL || ""}/api/v1`;

export class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

let onSignedOut = () => {};
/** Called when the server says the session is over. */
export const setSignedOutHandler = (handler) => {
  onSignedOut = handler;
};

/** Calls the API and returns { data, message }. Throws an ApiError with words fit to show. */
export const request = async (path, { method = "GET", body, signal } = {}) => {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      signal,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/login")) onSignedOut();
    const errors = json?.errors || [];
    throw new ApiError(errors[0] || json?.message || "Something went wrong. Try again.", res.status, errors);
  }
  return { data: json?.data, message: json?.message };
};

export const getData = async (path, options) => (await request(path, options)).data;

/** Adds the viewer's time zone, so activity lands on the right day. */
export const withOffset = (path) => `${path}?utcOffset=${-new Date().getTimezoneOffset()}`;
