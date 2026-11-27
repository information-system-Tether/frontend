const DIARY_URL = "http://localhost:8002";

const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

export const createHealthProfile = async (data) => {
  const response = await fetch(`${DIARY_URL}/health/me`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    if (Array.isArray(error.detail)) {
      throw new Error(error.detail[0].msg);
    }
    throw new Error(error.detail || "Ошибка создания профиля");
  }

  return response.json();
};

export const getHealthProfile = async () => {
  const response = await fetch(`${DIARY_URL}/health/me`, {
    method: "GET",
    headers: getHeaders(),
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("Профиль не найден");
    }
    const error = await response.json();
    throw new Error(error.detail || "Ошибка загрузки профиля");
  }

  return response.json();
};

export const updateHealthProfile = async (data) => {
  const response = await fetch(`${DIARY_URL}/health/me`, {
    method: "PATCH",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Ошибка обновления профиля");
  }

  return response.json();
};

export const getBaseProducts = async () => {
  const response = await fetch(`${DIARY_URL}/products/base`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    throw new Error("Ошибка загрузки продуктов");
  }

  return response.json();
};

export const getDiaryDay = async (date) => {
  const response = await fetch(`${DIARY_URL}/diary/${date}`, {
    method: "GET",
    headers: getHeaders(),
  });

  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error("Ошибка загрузки дневника");
  }

  return response.json();
};

