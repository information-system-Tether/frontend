import { getToken, handleUnauthorized } from "./auth";

const DEFAULT_DIARY_URL = "http://localhost:8002";
const DIARY_URL = (import.meta.env?.VITE_DIARY_URL || DEFAULT_DIARY_URL).replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 15000;

const FALLBACK_MESSAGES = {
  400: "Некорректный запрос",
  401: "Требуется авторизация. Войдите снова.",
  403: "Доступ запрещён",
  404: "Данные не найдены",
  409: "Запись уже существует",
  422: "Проверьте правильность заполнения полей",
  500: "Сервис дневника временно недоступен. Попробуйте позже.",
};

const createError = (message, { status = 0 } = {}) => {
  const error = new Error(message);
  error.status = status;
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

  return createError(message, { status: response.status });
};

const request = async (
  path,
  { method = "GET", body, auth = true, fallbackMessage = "Ошибка запроса" } = {}
) => {
  const headers = { Accept: "application/json" };
  const token = auth ? getToken() : null;

  if (auth && !token) {
    handleUnauthorized();
    throw createError(FALLBACK_MESSAGES[401], { status: 401 });
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(`${DIARY_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const message =
      error?.name === "AbortError"
        ? "Сервис дневника не ответил вовремя. Попробуйте ещё раз."
        : "Не удалось связаться с сервисом дневника. Проверьте, что сервер запущен.";
    throw createError(message);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
    }
    throw await readErrorMessage(response, fallbackMessage);
  }

  if (response.status === 204) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    return null;
  }
};

const diaryDate = (value) => encodeURIComponent(value);

/* Профиль здоровья и нормы */

export const getHealthProfile = async () => {
  try {
    return await request("/health/me", { fallbackMessage: "Не удалось загрузить профиль" });
  } catch (error) {
    if (error.status === 404) {
      return null;
    }
    throw error;
  }
};

export const createHealthProfile = (data) =>
  request("/health/me", {
    method: "POST",
    body: data,
    fallbackMessage: "Не удалось создать профиль",
  });

export const updateHealthProfile = (data) =>
  request("/health/me", {
    method: "PATCH",
    body: data,
    fallbackMessage: "Не удалось обновить профиль",
  });

export const deleteHealthProfile = () =>
  request("/health/me", { method: "DELETE", fallbackMessage: "Не удалось удалить профиль" });

/* Листы дневника */

export const getDiarySheets = () =>
  request("/sheets/me", { fallbackMessage: "Не удалось загрузить дневник" });

export const getDiaryDay = async (date) => {
  try {
    return await request(`/sheets/me/${diaryDate(date)}`, {
      fallbackMessage: "Не удалось загрузить дневник за дату",
    });
  } catch (error) {
    if (error.status === 404) {
      return null;
    }
    throw error;
  }
};

export const createDiarySheet = (data) =>
  request("/sheets/me", {
    method: "POST",
    body: data,
    fallbackMessage: "Не удалось создать лист дневника",
  });

export const updateDiarySheet = (date, data) =>
  request(`/sheets/me/${diaryDate(date)}`, {
    method: "PATCH",
    body: data,
    fallbackMessage: "Не удалось обновить лист дневника",
  });

export const deleteDiarySheet = (date) =>
  request(`/sheets/me/${diaryDate(date)}`, {
    method: "DELETE",
    fallbackMessage: "Не удалось удалить лист дневника",
  });

/**
 * Записывает вес за дату: создаёт дневной лист или обновляет существующий.
 */
export const saveWeightForDate = async (date, weight) => {
  const sheet = await getDiaryDay(date);

  if (!sheet) {
    try {
      return await createDiarySheet({ sheet_date: date, weight });
    } catch (error) {
      if (error.status === 409) {
        return updateDiarySheet(date, { weight });
      }
      throw error;
    }
  }

  return updateDiarySheet(date, { weight });
};

/* Записи приёмов пищи и воды */

export const addEntry = (date, data) =>
  request(`/sheets/me/${diaryDate(date)}/entries`, {
    method: "POST",
    body: data,
    fallbackMessage: "Не удалось добавить запись",
  });

export const updateEntry = (id, data) =>
  request(`/entries/me/${id}`, {
    method: "PATCH",
    body: data,
    fallbackMessage: "Не удалось обновить запись",
  });

export const deleteEntry = (id) =>
  request(`/entries/me/${id}`, {
    method: "DELETE",
    fallbackMessage: "Не удалось удалить запись",
  });

/* Продукты и избранное */

export const getBaseProducts = () =>
  request("/products/base", { auth: false, fallbackMessage: "Не удалось загрузить каталог продуктов" });

export const getUserProducts = () =>
  request("/products/me", { fallbackMessage: "Не удалось загрузить свои продукты" });

export const createUserProduct = (data) =>
  request("/products/me", {
    method: "POST",
    body: data,
    fallbackMessage: "Не удалось создать продукт",
  });

export const updateUserProduct = (id, data) =>
  request(`/products/me/${id}`, {
    method: "PATCH",
    body: data,
    fallbackMessage: "Не удалось обновить продукт",
  });

export const deleteUserProduct = (id) =>
  request(`/products/me/${id}`, {
    method: "DELETE",
    fallbackMessage: "Не удалось удалить продукт",
  });

export const getFavorites = () =>
  request("/favorites/me", { fallbackMessage: "Не удалось загрузить избранное" });

export const addFavorite = (data) =>
  request("/favorites/me", {
    method: "POST",
    body: data,
    fallbackMessage: "Не удалось добавить в избранное",
  });

export const removeFavorite = (id) =>
  request(`/favorites/me/${id}`, {
    method: "DELETE",
    fallbackMessage: "Не удалось удалить из избранного",
  });

/* Аналитика и синхронизация */

export const getDynamics = ({ startDate, endDate } = {}) => {
  const params = new URLSearchParams();
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);
  const query = params.toString();

  return request(`/sheets/me/dynamics${query ? `?${query}` : ""}`, {
    fallbackMessage: "Не удалось загрузить динамику",
  });
};

export const getWeeklyStats = () =>
  request("/stats/weekly", { fallbackMessage: "Не удалось загрузить статистику за неделю" });

export const getSummaryStats = (periodDays = 30) =>
  request(`/stats/summary?period_days=${periodDays}`, {
    fallbackMessage: "Не удалось загрузить сводную статистику",
  });

export const getAdvice = () =>
  request("/advice", { fallbackMessage: "Не удалось загрузить рекомендации" });

export const getSyncData = () =>
  request("/sync/me", { fallbackMessage: "Не удалось выгрузить данные пользователя" });
