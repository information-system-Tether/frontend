import { useState, useEffect } from "react";
import { useMediaQuery } from "./useMediaQuery";
import { Link, useNavigate } from "react-router-dom";
import {
  getDiaryDay,
  getHealthProfile,
  getSummaryStats,
  getWeeklyStats,
} from "../api/diary";
import { getCurrentUser } from "../api/auth";
import {
  formatDateRange,
  formatTime,
  formatWeekdayDayMonth,
  formatWeekdayShort,
  round0,
  round1,
  shiftISODate,
  todayISO,
} from "../utils/date";
import { IconAddRecord } from "../assets/IconAddRecord";
import { MetricCard } from "./MetricCard";
import Sidebar from "./Sidebar";
import metricIcon from "../assets/metric-icon.svg";
import metricIcon2 from "../assets/metric-icon-2.svg";
import stepsIcon from "../assets/steps.svg";
import bottomIcon from "../assets/mobile_bottom.svg"; 

export const HomePage = () => {
  const [isRecordDialogOpen, setIsRecordDialogOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [weekly, setWeekly] = useState(null);
  const [summary, setSummary] = useState(null);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const navigate = useNavigate();
  const today = todayISO();

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        const [userData, profileData, dayData, weeklyData, summaryData] = await Promise.all([
          getCurrentUser().catch(() => null),
          getHealthProfile(),
          getDiaryDay(today).catch(() => null),
          getWeeklyStats().catch(() => null),
          getSummaryStats(30).catch(() => null),
        ]);

        if (cancelled) {
          return;
        }
        if (!profileData) {
          navigate("/onboarding", { replace: true });
          return;
        }

        setUser(userData);
        setProfile(profileData);
        setSheet(dayData);
        setWeekly(weeklyData);
        setSummary(summaryData);
      } catch (err) {
        console.error("Не удалось загрузить данные главной страницы", err);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [navigate, today]);

  const closeDialog = () => setIsRecordDialogOpen(false);

  const targetCalories = profile
    ? round0((Number(profile.min_target_calories) + Number(profile.max_target_calories)) / 2)
    : 2000;
  const currentCalories = sheet ? round0(sheet.total_calories) : 0;
  const remainingCalories = Math.max(targetCalories - currentCalories, 0);
  const caloriePercent = targetCalories
    ? Math.min(100, Math.round((currentCalories / targetCalories) * 100))
    : 0;

  const targetProteins = profile ? round0(profile.target_proteins) : 120;
  const currentProteins = sheet ? round1(sheet.total_proteins) : 0;
  const proteinPercent = targetProteins
    ? Math.min(100, Math.round((currentProteins / targetProteins) * 100))
    : 0;

  const targetFats = profile ? round0(profile.target_fats) : 65;
  const currentFats = sheet ? round1(sheet.total_fats) : 0;
  const fatPercent = targetFats ? Math.min(100, Math.round((currentFats / targetFats) * 100)) : 0;

  const waterMl = sheet ? round0(Number(sheet.total_water) * 1000) : 0;
  const waterGoalMl = profile ? round0(Number(profile.target_water) * 1000) : 2000;
  const waterPercent = waterGoalMl
    ? Math.min(100, Math.round((waterMl / waterGoalMl) * 100))
    : 0;
  const remainingWaterMl = Math.max(waterGoalMl - waterMl, 0);

  const lastWaterEntry = [...(sheet?.entries || [])]
    .filter((entry) => Number(entry.water) > 0)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  const lastWaterText = lastWaterEntry
    ? `+${round0(Number(lastWaterEntry.water) * 1000)} мл в ${formatTime(lastWaterEntry.created_at)}`
    : `${waterPercent}% дневной цели`;

  const targetSteps = profile ? Number(profile.target_steps) || 0 : 0;
  const currentWeight = profile ? round1(profile.weight) : 0;
  const weightDiff = summary?.weight_diff != null ? round1(summary.weight_diff) : null;
  const weightDiffText =
    weightDiff === null
      ? "Нет данных за 30 дней"
      : `${weightDiff > 0 ? "+" : ""}${weightDiff} кг за 30 дней`;

  const weekDates = Array.from({ length: 7 }, (_, index) => shiftISODate(index - 6));
  const weeklyByDate = new Map((weekly?.days || []).map((day) => [day.sheet_date, day]));
  const weekBars = weekDates.map((date) => ({
    date,
    label: formatWeekdayShort(date),
    calories: round0(weeklyByDate.get(date)?.calories || 0),
  }));
  const maxWeekCalories = Math.max(...weekBars.map((day) => day.calories), targetCalories, 1);
  const weekLabel = weekly
    ? formatDateRange(weekly.start_date, weekly.end_date)
    : formatDateRange(shiftISODate(-6), today);

  const displayName = user?.login || "друг";
  const avatarLetter = displayName.charAt(0).toUpperCase();

  if (isDesktop) {
    return (
      <>
        <div className="flex min-h-screen items-start relative bg-[#f7fbf2]" data-m3-mode="green-LT" data-shape-mode="baseline">
          <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />

          <div className="flex flex-col items-start relative flex-1 grow">
            <header className="flex h-[88px] items-center gap-3 pl-8 pr-10 py-0 relative self-stretch w-full border-b border-[#c1c9be]">
              <div className="flex-1 flex flex-col items-start justify-center">
                <h1 className="font-m3-headline-large text-[#181d18] truncate">
                  Привет, {displayName}!
                </h1>
                <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">
                  {formatWeekdayDayMonth(today)}
                </p>
              </div>

              <div className="inline-flex h-12 items-center justify-center relative">
                <button
                  type="button"
                  onClick={() => setIsRecordDialogOpen(true)}
                  className="inline-flex bg-lightgreen-adarkorange rounded-[100px] flex-col items-center justify-center relative overflow-hidden transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen focus-visible:ring-offset-2"
                >
                  <span className="inline-flex items-center justify-center gap-2 px-4 py-2.5">
                    <IconAddRecord className="!relative !w-5 !h-5" />
                    <span className="font-m3-label-large text-white whitespace-nowrap">
                      Добавить запись
                    </span>
                  </span>
                </button>
              </div>

              <Link to="/profile" className="relative w-11 h-11 bg-lightgreen-alightgreen rounded-[22px] overflow-hidden focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen focus-visible:ring-offset-2" aria-label="Профиль пользователя">
                <span className="absolute inset-0 flex items-center justify-center text-lightgreen-adarkgreen text-base font-medium">
                  {avatarLetter}
                </span>
              </Link>
            </header>

            <main className="flex-col items-start gap-6 p-10 self-stretch w-full flex relative">
              <div className="gap-8 self-stretch w-full flex items-start relative">
                <section className="flex-col gap-6 flex-1 flex items-start relative">
                  <article className="flex flex-col w-full p-6 bg-[#f1f5ec] rounded-[var(--shape-corner-large)] relative">
                    <div className="flex items-center gap-8">
                      <div
                        className="relative flex items-center justify-center w-[130px] h-[130px] rounded-full"
                        style={{
                          background: `conic-gradient(var(--lightgreen-adarkorange) 0% ${100 - caloriePercent}%, var(--lightgreen-adarkgreen) ${100 - caloriePercent}% 100%)`,
                        }}
                      >
                        <div className="absolute inset-[24px] bg-[#f1f5ec] rounded-full flex flex-col items-center justify-center">
                          <span className="font-m3-headline-medium text-3xl text-lightgreen-adarkgreen">
                            {currentCalories}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            из {targetCalories} ккал
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col flex-1 gap-4">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">
                            Осталось употребить
                          </p>
                          <p className="text-xl font-medium text-[#181d18]">
                            {remainingCalories} ккал
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Белки</span>
                            <span>{currentProteins} г из {targetProteins} г</span>
                          </div>
                          <div className="w-full h-2 bg-lightgreen-alightgreen rounded-full">
                            <div className="h-full bg-lightgreen-adarkgreen rounded-full" style={{ width: `${proteinPercent}%` }} />
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="flex justify-between text-xs text-gray-600">
                            <span>Жиры</span>
                            <span>{currentFats} г из {targetFats} г</span>
                          </div>
                          <div className="w-full h-2 bg-lightgreen-alightgreen rounded-full">
                            <div className="h-full bg-lightgreen-adarkgreen rounded-full" style={{ width: `${fatPercent}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>

                  <div className="flex items-start gap-5 relative self-stretch w-full">
                    <MetricCard
                      title="Вода"
                      value={`${waterMl} / ${waterGoalMl} мл`}
                      subtitle={lastWaterText}
                      icon={metricIcon}
                      iconClassName="relative w-6 h-[26.82px] mt-[-3.82px]"
                    />
                    <MetricCard
                      title="Шаги"
                      value="—"
                      subtitle={`Цель: ${targetSteps.toLocaleString("ru-RU")} шагов`}
                      icon={stepsIcon}
                      iconClassName="relative w-6 h-6 mt-[-1.00px]"
                    />
                    <MetricCard
                      title="Активность"
                      value="—"
                      subtitle="Нет данных"
                      icon={metricIcon2}
                      iconClassName="relative w-6 h-[24.49px] mt-[-1.49px]"
                    />
                  </div>

                  <article className="flex flex-col w-full p-6 bg-[#f1f5ec] rounded-[var(--shape-corner-large)] relative">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="font-m3-title-large font-normal text-3xl text-[#181d18]">
                        Баланс недели
                      </h2>
                      <span className="text-xs text-gray-500">{weekLabel}</span>
                    </div>
                    <div className="flex items-end justify-between w-full h-[120px] gap-4">
                      {weekBars.map((day) => (
                        <div
                          key={day.date}
                          className="flex flex-col items-center flex-1 h-full justify-end"
                        >
                          <div
                            className={`w-full rounded-t-md ${
                              day.date === today
                                ? "bg-lightgreen-adarkorange"
                                : "bg-lightgreen-alightorange"
                            }`}
                            style={{
                              height: `${Math.max(2, Math.round((day.calories / maxWeekCalories) * 100))}%`,
                            }}
                            title={`${day.calories} ккал`}
                          />
                          <span className="text-xs text-gray-500 mt-2">
                            {day.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                </section>

                <section className="flex flex-col w-[380px] items-start gap-5 relative">
                  <article className="flex flex-col w-full p-6 bg-[#f1f5ec] rounded-[var(--shape-corner-large)] relative">
                    <h2 className="font-m3-title-large font-normal text-[#181d18] mb-2">
                      Текущий вес
                    </h2>
                    <p className="font-m3-headline-medium text-[#181d18] mb-1">
                      {currentWeight} кг
                    </p>
                    <p className="text-xs text-lightgreen-adarkgreen">
                      {weightDiffText}
                    </p>
                  </article>

                  <article className="flex flex-col w-full p-6 bg-[#f1f5ec] rounded-[var(--shape-corner-large)] relative">
                    <h2 className="font-m3-title-large font-normal text-3xl text-[#181d18] mb-3">
                      Фокус дня
                    </h2>
                    <p className="text-sm text-gray-600 mb-4">
                      {remainingWaterMl > 0
                        ? `Осталось выпить ${remainingWaterMl} мл воды.`
                        : "Дневная норма воды выполнена."}{" "}
                      Цель по шагам — {targetSteps.toLocaleString("ru-RU")}.
                    </p>
                    <div className="w-full h-2 bg-lightgreen-alightgreen rounded-full relative">
                      <div className="absolute top-0 left-0 h-full bg-lightgreen-adarkgreen rounded-full" style={{ width: `${waterPercent}%` }} />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                      <span>{waterMl}</span>
                      <span>{waterGoalMl}</span>
                    </div>
                  </article>
                </section>
              </div>
            </main>
          </div>
        </div>

        {isRecordDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
            <section className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="record-dialog-title">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 id="record-dialog-title" className="font-m3-headline-large text-[#181d18] text-xl">
                    Добавить запись
                  </h2>
                  <p className="mt-2 text-sm text-lightgreen-adarkgreen">
                    Выберите тип записи для сегодняшнего дня.
                  </p>
                </div>
                <button type="button" onClick={closeDialog} className="rounded-full px-2 py-1 text-xl text-lightgreen-adarkgreen focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen" aria-label="Закрыть окно">
                  ×
                </button>
              </div>
              <div className="mt-6 grid gap-3">
                {["Питание", "Вода", "Тренировка"].map((label) => (
                  <button key={label} type="button" onClick={closeDialog} className="rounded-xl bg-[#f1f5ec] px-4 py-3 text-left text-sm text-lightgreen-adarkgreen transition-colors hover:bg-lightgreen-alightgreen focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen">
                    {label}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#f7fbf2] flex flex-col">
      <div className="flex-1 px-5 pt-6 pb-2 overflow-y-auto">
        <div className="flex justify-between items-center mb-5">
          <div className="flex flex-col gap-[3px]">
            <div className="text-gray-500 text-xs font-normal font-inter uppercase">
              {formatWeekdayDayMonth(today)}
            </div>
            <div className="text-[#181d18] text-3xl font-normal font-roboto leading-9">
              Привет, {displayName}!
            </div>
          </div>
          <Link to="/profile" className="w-10 h-10 bg-lightgreen-alightgreen rounded-full flex justify-center items-center" aria-label="Профиль пользователя">
            <div className="text-lightgreen-adarkgreen text-xs font-bold font-inter">
              {avatarLetter}
            </div>
          </Link>
        </div>

        <div className="w-full p-5 bg-[#f1f5ec] rounded-2xl flex items-center gap-4 mb-5">
          <div className="relative w-28 h-28 flex items-center justify-center rounded-full shrink-0">
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background: `conic-gradient(var(--lightgreen-adarkorange) 0% ${100 - caloriePercent}%, var(--lightgreen-adarkgreen) ${100 - caloriePercent}% 100%)`,
              }}
            />
            <div className="absolute inset-[16px] bg-[#f1f5ec] rounded-full flex flex-col items-center justify-center">
              <div className="text-[#181d18] text-xl font-bold font-inter">
                {currentCalories}
              </div>
              <div className="text-gray-500 text-[8px] font-normal font-inter">
                из {targetCalories} ккал
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <div className="text-gray-500 text-xs font-normal font-inter">
                Осталось употребить
              </div>
              <div className="text-lightgreen-adarkgreen text-2xl font-normal font-roboto leading-8">
                {remainingCalories} ккал
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-normal font-inter">Белки</span>
                <span className="text-[#181d18] font-semibold font-inter">
                  {currentProteins} г из {targetProteins} г
                </span>
              </div>
              <div className="w-full h-2 bg-lightgreen-alightgreen rounded-full">
                <div className="h-full bg-lightgreen-adarkgreen rounded-full" style={{ width: `${proteinPercent}%` }} />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-normal font-inter">Жиры</span>
                <span className="text-[#181d18] font-semibold font-inter">
                  {currentFats} г из {targetFats} г
                </span>
              </div>
              <div className="w-full h-2 bg-lightgreen-alightgreen rounded-full">
                <div className="h-full bg-lightgreen-adarkgreen rounded-full" style={{ width: `${fatPercent}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-4 mb-5">
          <div className="flex-1 p-5 bg-[#f1f5ec] rounded-2xl flex flex-col gap-3.5">
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-medium font-roboto">Вода</span>
              <img src={metricIcon} alt="" className="w-5 h-5" />
            </div>
            <div className="text-[#181d18] text-3xl font-normal font-roboto leading-9">
              {waterMl} / {waterGoalMl} мл
            </div>
            <div className="text-gray-500 text-xs font-normal font-inter">
              {waterPercent}% дневной цели
            </div>
          </div>

          <div className="flex-1 p-5 bg-[#f1f5ec] rounded-2xl flex flex-col gap-3.5">
            <div className="flex justify-between items-center">
              <span className="text-[#181d18] text-sm font-medium font-roboto">Шаги</span>
              <img src={stepsIcon} alt="" className="w-5 h-5" />
            </div>
            <div className="text-[#181d18] text-3xl font-normal font-roboto leading-9">
              —
            </div>
            <div className="text-gray-500 text-xs font-normal font-inter">
              Цель: {targetSteps.toLocaleString("ru-RU")} шагов
            </div>
          </div>
        </div>

        <div className="w-full p-4 bg-[#e0e4db] rounded-xl flex flex-col gap-3 mb-6">
          <div className="flex justify-between items-center">
            <div className="flex flex-col gap-[3px]">
              <div className="text-[#181d18] text-base font-semibold font-inter">
                Текущий вес
              </div>
              <div className="text-gray-500 text-xs font-normal font-inter">
                Взвешивание сегодня утром
              </div>
            </div>
            <div className="text-lightgreen-adarkgreen text-xl font-bold font-inter">
              {currentWeight} кг
            </div>
          </div>
        </div>
      </div>

      <div className="w-full bg-white border-t border-[#c1c9be] flex flex-col">
        <div className="w-full h-16 flex justify-center items-center">
          <Link to="/home" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 bg-lightgreen-alightgreen rounded-2xl flex justify-center items-center">
               <img src={bottomIcon} alt="" className="w-6 h-6" />
            </div>
            <span className="text-lightgreen-adarkgreen text-xs font-medium font-roboto">
              Главная
            </span>
          </Link>
          <Link to="/food-diary" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">
              Дневник
            </span>
          </Link>
          <Link to="/workouts" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
             <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">
              Тренировки
            </span>
          </Link>
          <Link to="/weight" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
             <div className="w-14 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">
              Вес
            </span>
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
    </div>
  );
};

export default HomePage;