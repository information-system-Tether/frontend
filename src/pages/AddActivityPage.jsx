import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import { getCurrentUser } from "../api/auth";
import { WORKOUT_TYPES, addWorkout, getWorkoutType } from "../utils/workouts";
import { todayISO } from "../utils/date";
import Sidebar from "./Sidebar";

const activities = WORKOUT_TYPES;

export const AddActivityPage = () => {
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [duration, setDuration] = useState("");
  const [startTime, setStartTime] = useState("");
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  useEffect(() => {
    let cancelled = false;

    getCurrentUser()
      .then((userData) => {
        if (!cancelled) {
          setUser(userData);
        }
      })
      .catch(() => null);

    return () => {
      cancelled = true;
    };
  }, []);

  const avatarLetter = (user?.login || "П").charAt(0).toUpperCase();
  const selectedType = selectedActivity ? getWorkoutType(selectedActivity) : null;
  const caloriesPerMinute = selectedType?.caloriesPerMinute ?? 10;
  const calculatedCalories =
    Number(duration) > 0 ? Math.round(Number(duration) * caloriesPerMinute) : 0;

  const handleSave = async () => {
    if (!selectedActivity) {
      setError("Выберите тип активности");
      return;
    }

    const minutes = Number(duration);
    if (!Number.isFinite(minutes) || minutes <= 0) {
      setError("Укажите длительность больше 0 минут");
      return;
    }
    if (!startTime) {
      setError("Укажите время начала");
      return;
    }

    setIsSaving(true);
    setError("");

    try {
      const currentUser = user || (await getCurrentUser().catch(() => null));
      const userId = currentUser?.id ?? currentUser?.login ?? "guest";

      addWorkout(
        userId,
        {
          type: selectedType.id,
          title: selectedType.label,
          duration: minutes,
          time: startTime,
          calories: calculatedCalories,
        },
        todayISO()
      );
      navigate("/workouts");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isDesktop) {
    return (
      <div
        className="flex min-h-screen items-start relative bg-[#f7fbf2]"
        data-m3-mode="green-LT"
        data-shape-mode="baseline"
      >
        <Sidebar isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

        <div className="flex flex-col items-start relative flex-1 grow">
          <header className="flex h-[88px] items-center gap-3 pl-8 pr-10 py-0 relative self-stretch w-full border-b border-[#c1c9be]">
            <button 
              onClick={() => navigate("/workouts")}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors"
              aria-label="Назад"
            >
              <span className="text-lightgreen-adarkgreen text-xl font-bold">←</span>
            </button>

            <div className="flex-1 flex flex-col items-start justify-center">
              <h1 className="font-m3-headline-large text-[#181d18] truncate">
                Добавить активность
              </h1>
              <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">
                Новая запись тренировки
              </p>
            </div>

            <Link
              to="/profile"
              className="relative w-11 h-11 bg-lightgreen-alightgreen rounded-full overflow-hidden focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen focus-visible:ring-offset-2"
              aria-label="Профиль пользователя"
            >
              <span className="absolute inset-0 flex items-center justify-center text-lightgreen-adarkgreen text-base font-medium">
                {avatarLetter}
              </span>
            </Link>
          </header>

          <main className="flex-col items-start gap-6 p-10 self-stretch w-full flex relative">
            <div className="self-stretch inline-flex justify-start items-start gap-10">
              <div className="flex-1 inline-flex flex-col justify-start items-start gap-5 overflow-hidden">
                <div className="self-stretch text-[#181d18] text-2xl font-normal font-roboto leading-8">
                  Выберите тип активности
                </div>
                <div className="w-full max-w-[760px] inline-flex justify-start items-start gap-4 flex-wrap content-start overflow-hidden">
                  {activities.map((act) => {
                    const isSelected = selectedActivity === act.id;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => setSelectedActivity(act.id)}
                        className={`w-60 h-28 rounded-2xl outline outline-1 outline-offset-[-1px] inline-flex flex-col justify-center items-center gap-2 overflow-hidden transition-colors ${
                          isSelected
                            ? "bg-lightgreen-alightgreen outline-lightgreen-adarkgreen"
                            : "bg-lightgreen-alightorange outline-lightgreen-adarkorange hover:bg-lightgreen-alightorange/80"
                        }`}
                      >
                        <img src={act.icon} alt="" className="w-6 h-6" />
                        <div className={`text-xs font-${isSelected ? 'bold' : 'medium'} font-inter text-lightgreen-adarkgreen`}>
                          {act.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-[480px] inline-flex flex-col justify-start items-start">
                <div className="self-stretch relative rounded-2xl inline-flex justify-start items-start">
                  <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-7 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch text-[#181d18] text-2xl font-normal font-roboto leading-8">
                        Параметры активности
                      </div>

                      <div className="self-stretch h-14 relative flex flex-col justify-start items-start">
                        <div className="self-stretch flex-1 rounded-lg outline outline-1 outline-offset-[-1px] outline-[#c1c9be] flex flex-col justify-start items-start">
                          <div className="self-stretch flex-1 pl-4 py-1 rounded-lg inline-flex justify-start items-start gap-1">
                            <div className="flex-1 h-12 py-1 relative inline-flex flex-col justify-center items-start">
                              <div className="self-stretch inline-flex justify-start items-center">
                                <input
                                  type="number"
                                  value={duration}
                                  onChange={(e) => setDuration(e.target.value)}
                                  className="flex-1 bg-transparent text-[#181d18] text-base font-normal font-roboto leading-6 tracking-wide outline-none"
                                />
                              </div>
                              <div className="px-1 absolute top-[-10px] left-0 bg-[#f1f5ec] inline-flex justify-start items-center">
                                <span className="text-gray-500 text-xs font-normal font-roboto leading-4 tracking-wide">
                                  Длительность (минут)
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="self-stretch h-14 relative flex flex-col justify-start items-start">
                        <div className="self-stretch flex-1 rounded-lg outline outline-1 outline-offset-[-1px] outline-[#c1c9be] flex flex-col justify-start items-start">
                          <div className="self-stretch flex-1 pl-4 py-1 rounded-lg inline-flex justify-start items-start gap-1">
                            <div className="flex-1 h-12 py-1 relative inline-flex flex-col justify-center items-start">
                              <div className="self-stretch inline-flex justify-start items-center">
                                <input
                                  type="time"
                                  value={startTime}
                                  onChange={(e) => setStartTime(e.target.value)}
                                  className="flex-1 bg-transparent text-[#181d18] text-base font-normal font-roboto leading-6 tracking-wide outline-none"
                                />
                              </div>
                              <div className="px-1 absolute top-[-10px] left-0 bg-[#f1f5ec] inline-flex justify-start items-center">
                                <span className="text-gray-500 text-xs font-normal font-roboto leading-4 tracking-wide">
                                  Время начала
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="self-stretch py-4 inline-flex justify-between items-start overflow-hidden">
                        <div className="inline-flex flex-col justify-start items-start gap-[3px] overflow-hidden">
                          <div className="text-lightgreen-adarkgreen text-xs font-normal font-inter">
                            Расчет калорий
                          </div>
                          <div className="text-[#181d18] text-base font-normal font-inter">
                            ~{caloriesPerMinute} ккал / мин
                          </div>
                        </div>
                        <div className="inline-flex flex-col justify-start items-end gap-[3px] overflow-hidden">
                          <div className="text-lightgreen-adarkgreen text-xs font-normal font-inter">
                            Будет сожжено
                          </div>
                          <div className="text-lightgreen-adarkgreen text-2xl font-normal font-roboto leading-8">
                            {calculatedCalories} ккал
                          </div>
                        </div>
                      </div>

                      {error && (
                        <div className="self-stretch text-red-500 text-sm font-inter">{error}</div>
                      )}

                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving}
                        className="self-stretch h-12 bg-lightgreen-adarkgreen rounded-[100px] inline-flex flex-col justify-center items-center overflow-hidden hover:opacity-90 transition-opacity disabled:opacity-50"
                      >
                        <span className="px-4 py-2.5 inline-flex justify-center items-center gap-2">
                          <span className="text-white text-sm font-medium font-roboto leading-5 tracking-tight">
                            {isSaving ? "Сохранение..." : "Сохранить тренировку"}
                          </span>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#f7fbf2] flex flex-col">
      <div className="flex-1 px-5 pt-4 pb-6 overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={() => navigate("/workouts")}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5"
            aria-label="Назад"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <div className="text-[#181d18] text-xl font-normal font-roboto leading-7">Добавить активность</div>
          <div className="w-10" />
        </div>

        <div className="text-[#181d18] text-2xl font-normal font-roboto leading-8 mb-4">
          Выберите тип активности
        </div>

        <div className="flex flex-wrap gap-2.5 mb-6">
          {activities.map((act) => {
            const isSelected = selectedActivity === act.id;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedActivity(act.id)}
                className={`w-28 h-16 rounded-2xl outline outline-1 outline-offset-[-1px] flex flex-col justify-center items-center gap-2 ${
                  isSelected
                    ? "bg-lightgreen-alightgreen outline-lightgreen-adarkgreen"
                    : "bg-lightgreen-alightorange outline-lightgreen-adarkorange"
                }`}
              >
                <img src={act.icon} alt="" className="w-6 h-6" />
                <div className={`text-xs font-${isSelected ? 'bold' : 'medium'} font-inter text-lightgreen-adarkgreen`}>
                  {act.label}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col h-14 bg-[#e0e4db] rounded-t-md">
            <div className="flex-1 px-4 py-1 flex flex-col justify-center">
              <label className="text-gray-500 text-xs font-roboto tracking-wide mb-0.5">Длительность (минут)</label>
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full bg-transparent text-[#181d18] text-base font-roboto outline-none p-0"
              />
            </div>
            <div className="h-px bg-gray-400 w-full" />
          </div>

          <div className="flex flex-col h-14 bg-[#e0e4db] rounded-t-md">
            <div className="flex-1 px-4 py-1 flex flex-col justify-center">
              <label className="text-gray-500 text-xs font-roboto tracking-wide mb-0.5">Время начала</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-transparent text-[#181d18] text-base font-roboto outline-none p-0"
              />
            </div>
            <div className="h-px bg-gray-400 w-full" />
          </div>
        </div>

        <div className="w-full p-4 bg-[#f1f5ec] rounded-2xl flex justify-between items-center mb-6">
          <div className="flex flex-col gap-[3px]">
            <div className="text-gray-500 text-xs font-normal font-inter">Расчет калорий</div>
            <div className="text-[#181d18] text-base font-semibold font-inter">
              ~{caloriesPerMinute} ккал / мин
            </div>
          </div>
          <div className="flex flex-col items-end gap-[3px]">
            <div className="text-gray-500 text-xs font-normal font-inter">Будет сожжено</div>
            <div className="text-lightgreen-adarkgreen text-2xl font-normal font-roboto leading-8">
              {calculatedCalories} ккал
            </div>
          </div>
        </div>

        {error && <div className="text-red-500 text-sm font-inter mb-4">{error}</div>}

        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="w-full h-12 bg-lightgreen-adarkgreen rounded-[100px] flex justify-center items-center text-white text-sm font-medium font-roboto hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {isSaving ? "Сохранение..." : "Сохранить"}
        </button>
      </div>
    </div>
  );
};

export default AddActivityPage;