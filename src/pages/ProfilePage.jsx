import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import { getHealthProfile, getSummaryStats, updateHealthProfile } from "../api/diary";
import { getCurrentUser, logoutUser } from "../api/auth";
import { round1 } from "../utils/date";
import Sidebar from "./Sidebar";
import bottomIcon from "../assets/mobile_bottom.svg";

const activityOptions = [
  { value: 1, label: "Сидячий" },
  { value: 2, label: "Низкий" },
  { value: 3, label: "Умеренный" },
  { value: 4, label: "Высокий" },
  { value: 5, label: "Экстремальный" },
];

const goalOptions = [
  { value: 1, label: "Снижение веса" },
  { value: 2, label: "Набор массы" },
  { value: 3, label: "Рекомпозиция" },
  { value: 4, label: "Удержание веса" },
];

export const ProfilePage = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalType, setModalType] = useState(null);
  const [form, setForm] = useState({});
  const [modalError, setModalError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    const fetchProfile = async () => {
      try {
        const [profileData, userData, summaryData] = await Promise.all([
          getHealthProfile(),
          getCurrentUser().catch(() => null),
          getSummaryStats(30).catch(() => null),
        ]);

        if (!cancelled) {
          setProfile(profileData);
          setUser(userData);
          setSummary(summaryData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const getActivityLabel = (level) => {
    const map = { 1: "Сидячий", 2: "Низкий", 3: "Умеренный", 4: "Высокий", 5: "Экстремальный" };
    return map[level] || "Неизвестно";
  };

  const getGoalLabel = (goal) => {
    const map = { 1: "Снижение веса", 2: "Набор массы", 3: "Рекомпозиция", 4: "Удержание веса" };
    return map[goal] || "Неизвестно";
  };

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7fbf2]">Загрузка профиля...</div>;
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7fbf2] gap-4">
        <p className="text-red-500">{error || "Профиль не найден"}</p>
        <Link to="/onboarding" className="px-6 py-2 bg-lightgreen-adarkorange text-white rounded-full">
          Пройти настройку заново
        </Link>
      </div>
    );
  }

  const displayName = user?.login || "Пользователь";
  const displayEmail = user?.email || "—";
  const avatarLetter = displayName.charAt(0).toUpperCase();

  const age = profile.age || 30;
  const heightCm = Math.round(profile.height * 100);
  const weight = round1(profile.weight);
  const weightDiff = summary?.weight_diff != null ? round1(summary.weight_diff) : null;
  const weightDiffText =
    weightDiff === null ? "—" : `${weightDiff > 0 ? "+" : ""}${weightDiff} кг`;

  const avgCalories = Math.round((profile.min_target_calories + profile.max_target_calories) / 2);

  const openModal = (type) => {
    setModalError("");
    if (type === "goal") {
      setForm({ target_goal: profile.target_goal });
    } else if (type === "personal") {
      setForm({
        gender: profile.gender,
        age: profile.age,
        height: heightCm,
        weight,
      });
    } else if (type === "activity") {
      setForm({
        activity_level: profile.activity_level,
        target_steps: profile.target_steps,
      });
    } else {
      setForm({});
    }
    setModalType(type);
  };

  const closeModal = () => {
    setModalType(null);
    setModalError("");
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveModal = async () => {
    setModalError("");
    setIsSaving(true);

    try {
      let payload = {};

      if (modalType === "goal") {
        payload = {
          target_goal: Number(form.target_goal),
          target_steps: profile.target_steps,
        };
      } else if (modalType === "personal") {
        const nextAge = Number(form.age);
        const nextHeight = Number(form.height);
        const nextWeight = Number(form.weight);

        if (!Number.isFinite(nextAge) || nextAge < 12 || nextAge > 125) {
          throw new Error("Укажите возраст от 12 до 125 лет");
        }
        if (!Number.isFinite(nextHeight) || nextHeight <= 0) {
          throw new Error("Укажите корректный рост");
        }
        if (!Number.isFinite(nextWeight) || nextWeight <= 0) {
          throw new Error("Укажите корректный вес");
        }

        payload = {
          gender: form.gender,
          age: nextAge,
          height: nextHeight / 100,
          weight: nextWeight,
          target_steps: profile.target_steps,
        };
      } else if (modalType === "activity") {
        payload = {
          activity_level: Number(form.activity_level),
          target_steps: Math.max(0, Number(form.target_steps) || 0),
        };
      } else if (modalType === "norms") {
        payload = { target_steps: profile.target_steps };
      }

      const updated = await updateHealthProfile(payload);
      setProfile(updated);
      setModalType(null);
    } catch (err) {
      setModalError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logoutUser();
    } finally {
      navigate("/login", { replace: true });
    }
  };

  const modalTitle = {
    goal: "Изменить цель",
    personal: "Личные данные",
    activity: "Активность и здоровье",
    norms: "Дневные нормы",
  }[modalType];

  const fieldClass =
    "w-full h-12 bg-[#f1f5ec] rounded-xl px-4 text-base text-[#181d18] font-inter outline-none";
  const labelClass = "flex flex-col gap-1 text-gray-500 text-xs font-inter";

  const modal = modalType ? (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          closeModal();
        }
      }}
    >
      <section
        className="w-full max-w-[440px] rounded-2xl bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="profile-modal-title" className="font-m3-headline-large text-[#181d18] text-xl">
            {modalTitle}
          </h2>
          <button
            type="button"
            onClick={closeModal}
            aria-label="Закрыть окно"
            className="rounded-full px-2 py-1 text-xl text-lightgreen-adarkgreen hover:bg-black/5"
          >
            ×
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {modalType === "goal" && (
            <label className={labelClass}>
              <span>Цель</span>
              <select
                value={form.target_goal ?? 1}
                onChange={(event) => updateForm("target_goal", event.target.value)}
                className={fieldClass}
              >
                {goalOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {modalType === "personal" && (
            <>
              <label className={labelClass}>
                <span>Пол</span>
                <select
                  value={form.gender ?? "m"}
                  onChange={(event) => updateForm("gender", event.target.value)}
                  className={fieldClass}
                >
                  <option value="m">Мужской</option>
                  <option value="f">Женский</option>
                </select>
              </label>
              <label className={labelClass}>
                <span>Возраст</span>
                <input
                  type="number"
                  min="12"
                  max="125"
                  value={form.age ?? ""}
                  onChange={(event) => updateForm("age", event.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className={labelClass}>
                <span>Рост (см)</span>
                <input
                  type="number"
                  min="50"
                  max="250"
                  value={form.height ?? ""}
                  onChange={(event) => updateForm("height", event.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className={labelClass}>
                <span>Вес (кг)</span>
                <input
                  type="number"
                  step="0.1"
                  value={form.weight ?? ""}
                  onChange={(event) => updateForm("weight", event.target.value)}
                  className={fieldClass}
                />
              </label>
            </>
          )}

          {modalType === "activity" && (
            <>
              <label className={labelClass}>
                <span>Уровень активности</span>
                <select
                  value={form.activity_level ?? 3}
                  onChange={(event) => updateForm("activity_level", event.target.value)}
                  className={fieldClass}
                >
                  {activityOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelClass}>
                <span>Цель шагов в день</span>
                <input
                  type="number"
                  min="0"
                  value={form.target_steps ?? 0}
                  onChange={(event) => updateForm("target_steps", event.target.value)}
                  className={fieldClass}
                />
              </label>
            </>
          )}

          {modalType === "norms" && (
            <div className="flex flex-col gap-2 text-sm text-[#181d18] font-inter">
              <div className="flex justify-between">
                <span className="text-gray-500">Калории</span>
                <span>
                  {Math.round(profile.min_target_calories)}–{Math.round(profile.max_target_calories)} ккал
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Белки</span>
                <span>{round1(profile.target_proteins)} г</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Жиры</span>
                <span>{round1(profile.target_fats)} г</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Углеводы</span>
                <span>{round1(profile.target_carbs)} г</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Вода</span>
                <span>{round1(profile.target_water)} л</span>
              </div>
              <p className="text-gray-500 text-xs leading-5 mt-2">
                Нормы рассчитываются автоматически по полу, возрасту, росту, весу и уровню активности.
                Нажмите «Пересчитать», чтобы обновить их по текущим данным.
              </p>
            </div>
          )}

          {modalError && <div className="text-red-500 text-sm font-inter">{modalError}</div>}
        </div>

        <div className="flex gap-3 mt-6">
          <button
            type="button"
            onClick={closeModal}
            className="flex-1 h-11 rounded-xl border border-[#c1c9be] text-[#181d18] text-sm font-medium font-inter"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={saveModal}
            disabled={isSaving}
            className="flex-1 h-11 rounded-xl bg-lightgreen-adarkgreen text-white text-sm font-medium font-inter disabled:opacity-50"
          >
            {isSaving ? "Сохранение..." : modalType === "norms" ? "Пересчитать" : "Сохранить"}
          </button>
        </div>
      </section>
    </div>
  ) : null;

  if (isDesktop) {
    return (
      <div className="flex min-h-screen items-start relative bg-[#f7fbf2]" data-m3-mode="green-LT" data-shape-mode="baseline">
        <Sidebar isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

        <div className="flex flex-col items-start relative flex-1 grow">
          <header className="flex h-[88px] items-center gap-3 pl-8 pr-10 py-0 relative self-stretch w-full border-b border-[#c1c9be]">
            <div className="flex-1 flex flex-col items-start justify-center">
              <h1 className="font-m3-headline-large text-[#181d18] truncate">
                Профиль пользователя
              </h1>
              <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">
                Ваши данные, цели и дневные нормы
              </p>
            </div>

            <Link to="/profile" className="relative w-11 h-11 bg-lightgreen-alightgreen rounded-full overflow-hidden focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen focus-visible:ring-offset-2" aria-label="Профиль пользователя">
              <span className="absolute inset-0 flex items-center justify-center text-lightgreen-adarkgreen text-base font-medium">
                {avatarLetter}
              </span>
            </Link>
          </header>

          <main className="flex-col items-start gap-6 p-10 self-stretch w-full flex relative">
            <div className="self-stretch grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-3 flex flex-col gap-5">
                <div className="self-stretch relative rounded-2xl flex justify-start items-start">
                  <div className="w-full h-full absolute bg-lightgreen-alightgreen rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch flex flex-col justify-start items-center gap-3 overflow-hidden">
                        <div className="w-16 h-16 relative rounded-full bg-white flex items-center justify-center">
                          <span className="text-lightgreen-adarkgreen text-xl font-medium">{avatarLetter}</span>
                        </div>
                        <div className="self-stretch text-center text-lightgreen-adarkgreen text-2xl font-normal font-roboto leading-9">
                          {displayName}
                        </div>
                        <div className="self-stretch text-center text-lightgreen-adarkgreen text-sm font-normal font-inter">
                          {displayEmail}
                        </div>
                      </div>
                      <Link to="/onboarding" className="self-stretch h-12 bg-lightgreen-adarkorange rounded-[100px] flex justify-center items-center hover:opacity-90 transition-opacity">
                        <span className="text-white text-sm font-medium font-roboto leading-5 tracking-tight">
                          Редактировать профиль
                        </span>
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="self-stretch h-11 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-inter hover:bg-black/5 transition-colors disabled:opacity-50"
                      >
                        {isLoggingOut ? "Выход..." : "Выйти из аккаунта"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="self-stretch relative rounded-2xl flex justify-start items-start">
                  <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch text-[#181d18] text-xl font-normal font-roboto leading-7">
                        Ваша цель
                      </div>
                      <div className="text-lightgreen-adarkgreen text-2xl font-normal font-roboto leading-8">
                        {getGoalLabel(profile.target_goal)}
                      </div>
                      <div className="self-stretch flex flex-col gap-2 mt-2">
                        <div className="flex justify-between items-center">
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Текущий вес</span>
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">{weight} кг</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Изменение за 30 дней</span>
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">{weightDiffText}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openModal("goal")}
                        className="mt-2 h-10 px-4 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto hover:bg-black/5 transition-colors self-start"
                      >
                        Изменить цель
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex flex-col gap-5">
                <div className="self-stretch relative rounded-2xl flex justify-start items-start">
                  <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-5">
                      <div className="self-stretch text-[#181d18] text-xl font-normal font-roboto leading-7">
                        Личные данные
                      </div>
                      
                      <div className="flex flex-col gap-1">
                        <div className="text-gray-500 text-xs font-normal font-inter">Возраст</div>
                        <div className="text-[#181d18] text-base font-normal font-inter">{age} лет</div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="text-gray-500 text-xs font-normal font-inter">Пол</div>
                        <div className="text-[#181d18] text-base font-normal font-inter">{profile.gender === "m" ? "Мужской" : "Женский"}</div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="text-gray-500 text-xs font-normal font-inter">Рост</div>
                        <div className="text-[#181d18] text-base font-normal font-inter">{heightCm} см</div>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => openModal("personal")}
                        className="h-10 px-4 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto hover:bg-black/5 transition-colors self-start mt-2"
                      >
                        Изменить
                      </button>
                    </div>
                  </div>
                </div>

                <div className="self-stretch relative rounded-2xl flex justify-start items-start">
                  <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-5">
                      <div className="self-stretch text-[#181d18] text-xl font-normal font-roboto leading-7">
                        Активность и здоровье
                      </div>
                      
                      <div className="flex flex-col gap-1">
                        <div className="text-gray-500 text-xs font-normal font-inter">Уровень активности</div>
                        <div className="text-[#181d18] text-base font-normal font-inter">{getActivityLabel(profile.activity_level)}</div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="text-gray-500 text-xs font-normal font-inter">Цель шагов</div>
                        <div className="text-[#181d18] text-base font-normal font-inter">{profile.target_steps} шагов</div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <div className="text-gray-500 text-xs font-normal font-inter">Единицы измерения</div>
                        <div className="text-[#181d18] text-base font-normal font-inter">кг · см · мл</div>
                      </div>
                      
                      <button
                        type="button"
                        onClick={() => openModal("activity")}
                        className="h-10 px-4 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto hover:bg-black/5 transition-colors self-start mt-2"
                      >
                        Изменить
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3 flex flex-col gap-5">
                <div className="self-stretch relative rounded-2xl flex justify-start items-start">
                  <div className="w-full h-full absolute bg-lightgreen-alightorange rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch text-[#181d18] text-xl font-normal font-roboto leading-7">
                        Дневные нормы
                      </div>
                      <div className="text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-10 mb-2">
                        {avgCalories} ккал
                      </div>
                      
                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex justify-between items-center">
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Белки</span>
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">{profile.target_proteins} г</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Жиры</span>
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">{profile.target_fats} г</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Углеводы</span>
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">{profile.target_carbs} г</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Вода</span>
                          <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">{profile.target_water} л</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openModal("norms")}
                        className="mt-4 h-10 px-4 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto hover:bg-black/5 transition-colors self-start"
                      >
                        Настроить нормы
                      </button>
                    </div>
                  </div>
                </div>

                <div className="self-stretch relative rounded-2xl flex justify-start items-start">
                  <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch text-[#181d18] text-xl font-normal font-roboto leading-7">
                        О ваших данных
                      </div>
                      <div className="self-stretch text-gray-500 text-sm font-normal font-inter leading-5">
                        Измерения и цели помогают отслеживать прогресс. Вы можете изменить их в любое время.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
        {modal}
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#f7fbf2] flex flex-col">
      <div className="flex-1 px-5 pt-4 pb-2 overflow-y-auto">
        <div className="flex items-center justify-between mb-2">
          <button type="button" className="w-10 h-10 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="text-[#181d18] text-xl font-normal font-roboto leading-7">Профиль пользователя</div>
          <div className="w-10" />
        </div>

        <div className="text-gray-500 text-sm font-normal font-inter leading-5 mb-6">
          Ваши данные, цели и дневные нормы
        </div>

        <div className="flex flex-col gap-5">
          <div className="w-full p-6 bg-lightgreen-alightgreen rounded-2xl flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center">
              <span className="text-lightgreen-adarkgreen text-xl font-medium">{avatarLetter}</span>
            </div>
            <div className="text-center text-lightgreen-adarkgreen text-lg font-normal font-inter">
              {displayName}
            </div>
            <div className="text-center text-lightgreen-adarkgreen text-sm font-normal font-inter">
              {displayEmail}
            </div>
            <Link to="/onboarding" className="w-full h-12 mt-2 bg-lightgreen-adarkorange rounded-[100px] flex justify-center items-center text-white text-sm font-medium font-roboto">
              Редактировать профиль
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="w-full h-11 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-inter disabled:opacity-50"
            >
              {isLoggingOut ? "Выход..." : "Выйти из аккаунта"}
            </button>
          </div>

          <div className="w-full p-6 bg-[#f1f5ec] rounded-2xl flex flex-col gap-4">
            <div className="text-[#181d18] text-xs font-normal font-inter">Ваша цель</div>
            <div className="text-[#181d18] text-xl font-normal font-roboto">{getGoalLabel(profile.target_goal)}</div>
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-normal font-inter">Текущий вес</span>
              <span className="text-[#181d18] text-sm font-semibold font-inter">{weight} кг</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-normal font-inter">Изменение за 30 дней</span>
              <span className="text-[#181d18] text-sm font-semibold font-inter">{weightDiffText}</span>
            </div>
            <button
              type="button"
              onClick={() => openModal("goal")}
              className="h-10 px-4 mt-2 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto self-start"
            >
              Изменить цель
            </button>
          </div>

          <div className="w-full p-6 bg-[#f1f5ec] rounded-2xl flex flex-col gap-4">
            <div className="text-[#181d18] text-xs font-normal font-inter">Личные данные</div>
            <div className="flex flex-col gap-1">
              <div className="text-gray-500 text-xs font-normal font-inter">Возраст</div>
              <div className="text-[#181d18] text-base font-normal font-inter">{age} лет</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="text-gray-500 text-xs font-normal font-inter">Пол</div>
              <div className="text-[#181d18] text-base font-normal font-inter">{profile.gender === "m" ? "Мужской" : "Женский"}</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="text-gray-500 text-xs font-normal font-inter">Рост</div>
              <div className="text-[#181d18] text-base font-normal font-inter">{heightCm} см</div>
            </div>
            <button
              type="button"
              onClick={() => openModal("personal")}
              className="h-10 px-4 mt-2 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto self-start"
            >
              Изменить
            </button>
          </div>

          <div className="w-full p-6 bg-[#f1f5ec] rounded-2xl flex flex-col gap-4">
            <div className="text-[#181d18] text-xs font-normal font-inter">Активность и здоровье</div>
            <div className="flex flex-col gap-1">
              <div className="text-gray-500 text-xs font-normal font-inter">Уровень активности</div>
              <div className="text-[#181d18] text-base font-normal font-inter">{getActivityLabel(profile.activity_level)}</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="text-gray-500 text-xs font-normal font-inter">Цель шагов</div>
              <div className="text-[#181d18] text-base font-normal font-inter">{profile.target_steps} шагов</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="text-gray-500 text-xs font-normal font-inter">Единицы измерения</div>
              <div className="text-[#181d18] text-base font-normal font-inter">кг · см · мл</div>
            </div>
            <button
              type="button"
              onClick={() => openModal("activity")}
              className="h-10 px-4 mt-2 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto self-start"
            >
              Изменить
            </button>
          </div>

          <div className="w-full p-6 bg-lightgreen-alightorange rounded-2xl flex flex-col gap-4">
            <div className="text-[#181d18] text-xs font-normal font-inter">Дневные нормы</div>
            <div className="text-[#181d18] text-xl font-normal font-roboto">{avgCalories} ккал</div>
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-normal font-inter">Белки</span>
              <span className="text-[#181d18] text-sm font-semibold font-inter">{profile.target_proteins} г</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-normal font-inter">Жиры</span>
              <span className="text-[#181d18] text-sm font-semibold font-inter">{profile.target_fats} г</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-normal font-inter">Углеводы</span>
              <span className="text-[#181d18] text-sm font-semibold font-inter">{profile.target_carbs} г</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-normal font-inter">Вода</span>
              <span className="text-[#181d18] text-sm font-semibold font-inter">{profile.target_water} л</span>
            </div>
            <button
              type="button"
              onClick={() => openModal("norms")}
              className="h-10 px-4 mt-2 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-roboto self-start"
            >
              Настроить нормы
            </button>
          </div>

          <div className="w-full p-6 bg-[#f1f5ec] rounded-2xl flex flex-col gap-4 mb-6">
            <div className="text-[#181d18] text-xs font-normal font-inter">О ваших данных</div>
            <div className="text-gray-500 text-sm font-normal font-inter leading-5">
              Измерения и цели помогают отслеживать прогресс. Вы можете изменить их в любое время.
            </div>
          </div>
        </div>
      </div>

      <div className="w-full bg-white border-t border-[#c1c9be] flex flex-col">
        <div className="w-full h-16 flex justify-center items-center">
          <Link to="/home" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Главная</span>
          </Link>
          <Link to="/food-diary" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Дневник</span>
          </Link>
          <Link to="/workouts" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Тренировки</span>
          </Link>
          <Link to="/weight" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Вес</span>
          </Link>
          <Link to="/knowledge" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">База</span>
          </Link>
        </div>
        <div className="self-stretch h-5 flex justify-center items-center">
          <div className="w-36 h-[5px] bg-[#181d18] rounded-full" />
        </div>
      </div>
      {modal}
    </div>
  );
};

export default ProfilePage;