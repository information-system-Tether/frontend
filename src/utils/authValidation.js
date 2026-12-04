export const LOGIN_MIN_LENGTH = 3;
export const LOGIN_MAX_LENGTH = 64;
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UPPERCASE_PATTERN = /\p{Lu}/u;
const DIGIT_PATTERN = /\d/;
const LETTER_PATTERN = /\p{L}/gu;

const countLetters = (value) => (value.match(LETTER_PATTERN) || []).length;

/**
 * Проверка логина по спецификации Auth Service 2.3:
 * 3–64 символа, не менее 3 букв.
 */
export const validateLogin = (login) => {
  const value = String(login ?? "").trim();

  if (!value) {
    return "Введите логин";
  }
  if (value.length < LOGIN_MIN_LENGTH) {
    return "Длина поля должна быть не менее 3 символов";
  }
  if (value.length > LOGIN_MAX_LENGTH) {
    return "Длина поля не должна превышать 64 символов";
  }
  if (countLetters(value) < 3) {
    return "Логин должен содержать как минимум 3 буквы";
  }

  return "";
};

/**
 * Проверка пароля при регистрации: 6–128 символов,
 * хотя бы одна заглавная буква и одна цифра.
 */
export const validateRegistrationPassword = (password) => {
  const value = String(password ?? "");

  if (!value) {
    return "Введите пароль";
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    return "Длина поля должна быть не менее 6 символов";
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return "Длина поля не должна превышать 128 символов";
  }
  if (!UPPERCASE_PATTERN.test(value)) {
    return "Пароль должен содержать хотя бы одну заглавную букву";
  }
  if (!DIGIT_PATTERN.test(value)) {
    return "Пароль должен содержать хотя бы одну цифру";
  }

  return "";
};

/**
 * Проверка пароля при входе: сервис принимает пароль длиной 6–128 символов.
 */
export const validateLoginPassword = (password) => {
  const value = String(password ?? "");

  if (!value) {
    return "Введите пароль";
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    return "Длина поля должна быть не менее 6 символов";
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    return "Длина поля не должна превышать 128 символов";
  }

  return "";
};

export const validateEmail = (email) => {
  const value = String(email ?? "").trim();

  if (!value) {
    return "Введите электронную почту";
  }
  if (!EMAIL_PATTERN.test(value)) {
    return "Некорректный формат адреса электронной почты";
  }

  return "";
};
