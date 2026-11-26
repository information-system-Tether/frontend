const AUTH_URL = "http://localhost:8001";

export const registerUser = async (data) => {
  const response = await fetch(`${AUTH_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      login: data.name, // В API это поле называется login, но мы шлем имя
      password: data.password,
      email: data.email,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    // Если ошибка валидации (массив), берем первое сообщение
    if (Array.isArray(error.detail)) {
      throw new Error(error.detail[0].msg);
    }
    throw new Error(error.detail || "Ошибка регистрации");
  }

  return response.json();
};

export const loginUser = async (email, password) => {
  const response = await fetch(`${AUTH_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // email как логин
    body: JSON.stringify({ login: email, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    if (Array.isArray(error.detail)) {
      throw new Error(error.detail[0].msg);
    }
    throw new Error(error.detail || "Неверный логин или пароль");
  }

  const data = await response.json();
  localStorage.setItem("token", data.access_token);
  return data;
};

export const logoutUser = async () => {
  const token = localStorage.getItem("token");
  if (!token) return;

  await fetch(`${AUTH_URL}/auth/logout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  localStorage.removeItem("token");
};

export const getCurrentUser = async () => {
  const token = localStorage.getItem("token");
  if (!token) return null;

  const response = await fetch(`${AUTH_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    localStorage.removeItem("token");
    return null;
  }

  return response.json();
};