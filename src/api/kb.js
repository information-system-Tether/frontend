const DEFAULT_KB_URL = "http://localhost:8003";
const KB_URL = (import.meta.env?.VITE_KB_URL || DEFAULT_KB_URL).replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 15000;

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

  return createError(message || fallbackMessage || "Ошибка запроса", {
    status: response.status,
  });
};

const request = async (path, { params, fallbackMessage = "Ошибка запроса" } = {}) => {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const query = search.toString();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(`${KB_URL}${path}${query ? `?${query}` : ""}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } catch (error) {
    const message =
      error?.name === "AbortError"
        ? "Сервис базы знаний не ответил вовремя. Попробуйте ещё раз."
        : "Не удалось связаться с сервисом базы знаний. Проверьте, что сервер запущен.";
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

/**
 * Статьи базы знаний с фильтрацией и пагинацией.
 * Ответ: { items, total, page, page_size, total_pages, has_next, has_prev }.
 */
export const getKbArticles = ({
  page = 1,
  pageSize = 10,
  category,
  block,
  q,
} = {}) =>
  request("/kb/paginated", {
    params: {
      page,
      page_size: pageSize,
      category,
      block,
      q,
    },
    fallbackMessage: "Не удалось загрузить статьи базы знаний",
  });

export const getKbBlocks = () =>
  request("/kb/blocks", { fallbackMessage: "Не удалось загрузить темы базы знаний" });

export const getKbArticle = (aid) =>
  request(`/kb/${encodeURIComponent(aid)}`, {
    fallbackMessage: "Не удалось загрузить статью",
  });

export const searchKbArticles = ({ q, page = 1, pageSize = 10, category, block } = {}) =>
  request("/kb/search", {
    params: { q, page, page_size: pageSize, category, block },
    fallbackMessage: "Не удалось выполнить поиск по базе знаний",
  });
