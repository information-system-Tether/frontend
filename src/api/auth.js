const DEFAULT_AUTH_URL = "http://localhost:8001";
const AUTH_URL = (import.meta.env?.VITE_AUTH_URL || DEFAULT_AUTH_URL).replace(/\/+$/, "");
const TOKEN_KEY = "token";
const REQUEST_TIMEOUT_MS = 15000;

const FALLBACK_MESSAGES = {
  401: "Требуется авторизация. Войдите снова.",
  403: "Доступ запрещён",
  409: "Пользователь с такими данными уже существует",
  422: "Проверьте правильность заполнения полей",
  429: "Слишком много попыток. Попробуйте позже.",
  500: "Сервис авторизации временно недоступен. Попробуйте позже.",
};

const createError = (message, { status = 0, retryAfter = null } = {}) => {
  const error = new Error(message);
  error.status = status;
  error.retryAfter = retryAfter;
  return error;
};

const readErrorMessage = async (response, fallbackMessage) => {
  let payload;

  try {
    payload = await response.json();
  } catch {
    /* тело ответа не JSON — используем сообщение по умолчанию */
  }

  const detail = payload?.detail;
  let message = "";

  if (Array.isArray(detail)) {
    message = detail
      .map((item) => item?.msg)
      .filter((item) => typeof item === "string" && item.length > 0)
      .join(". ");
  } else if (typeof detail === "string") {
    message = detail;
  } else if (detail && typeof detail.msg === "string") {
    message = detail.msg;
  }

  if (!message) {
    message = FALLBACK_MESSAGES[response.status] || fallbackMessage;
  }

  const retryAfterHeader = Number(response.headers.get("Retry-After"));
  const retryAfter = Number.isFinite(retryAfterHeader) && retryAfterHeader > 0 ? retryAfterHeader : null;

  return createError(message, { status: response.status, retryAfter });
};

const request = async (path, { method = "GET", body, token, fallbackMessage = "Ошибка запроса" } = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(`${AUTH_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const message =
      error?.name === "AbortError"
        ? "Сервис авторизации не ответил вовремя. Попробуйте ещё раз."
        : "Не удалось связаться с сервисом авторизации. Проверьте, что сервер запущен.";
    throw createError(message);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw await readErrorMessage(response, fallbackMessage);
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
};

export const saveSession = (accessToken) => {
  try {
    localStorage.setItem(TOKEN_KEY, accessToken);
  } catch {
    /* localStorage может быть недоступен в приватном режиме */
  }
};

export const clearSession = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* localStorage может быть недоступен в приватном режиме */
  }
};

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const decodeTokenPayload = (token) => {
  const payloadPart = token.split(".")[1];
  if (!payloadPart) {
    return null;
  }

  try {
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
};

export const isTokenExpired = (token) => {
  const payload = decodeTokenPayload(token);
  if (!payload || typeof payload.exp !== "number") {
    return false;
  }
  return payload.exp * 1000 <= Date.now();
};

/**
 * Есть ли в браузере непросроченный JWT. Окончательную проверку выполняет /auth/me.
 */
export const hasStoredSession = () => {
  const token = getToken();
  if (!token) {
    return false;
  }
  if (isTokenExpired(token)) {
    clearSession();
    return false;
  }
  return true;
};

export const registerUser = async ({ login, email, password }) => {
  return request("/auth/register", {
    method: "POST",
    body: {
      login: String(login ?? "").trim(),
      email: String(email ?? "").trim(),
      password: String(password ?? ""),
    },
    fallbackMessage: "Не удалось зарегистрироваться",
  });
};

export const loginUser = async (login, password) => {
  const data = await request("/auth/login", {
    method: "POST",
    body: {
      login: String(login ?? "").trim(),
      password: String(password ?? ""),
    },
    fallbackMessage: "Не удалось войти",
  });

  if (!data || typeof data.access_token !== "string" || !data.access_token) {
    throw createError("Сервис авторизации вернул некорректный ответ");
  }

  saveSession(data.access_token);
  return data;
};

export const getCurrentUser = async () => {
  const token = getToken();

  if (!token) {
    return null;
  }
  if (isTokenExpired(token)) {
    clearSession();
    return null;
  }

  try {
    return await request("/auth/me", {
      token,
      fallbackMessage: "Не удалось получить данные пользователя",
    });
  } catch (error) {
    if (error.status === 401 || error.status === 403) {
      clearSession();
      return null;
    }
    throw error;
  }
};

export const logoutUser = async () => {
  const token = getToken();

  if (token) {
    try {
      await request("/auth/logout", {
        method: "POST",
        token,
        fallbackMessage: "Не удалось завершить сеанс",
      });
    } catch {
      /* даже если сервис недоступен, локальная сессия всё равно очищается */
    }
  }

  clearSession();
};

/**
 * Реакция на 401 от защищённых сервисов: сбрасываем сессию и уводим на вход.
 */
export const handleUnauthorized = () => {
  clearSession();

  if (typeof window !== "undefined" && window.location.pathname !== "/login") {
    window.location.replace("/login");
  }
};
