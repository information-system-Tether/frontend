import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import {
  getDynamics,
  getHealthProfile,
  getSummaryStats,
  saveWeightForDate,
  updateHealthProfile,
} from "../api/diary";
import { getCurrentUser } from "../api/auth";
import {
  formatDayMonth,
  round1,
  shiftISODate,
  todayISO,
} from "../utils/date";
import Sidebar from "./Sidebar";
import { IconAddRecord } from "../assets/IconAddRecord";
import scalesIcon from "../assets/scales.svg";
import bottomIcon from "../assets/mobile_bottom.svg";

const WeightChart = ({ isMobile, values }) => {
  const points = values.map((value, index) => {
    if (values.length === 1) {
      return { x: 500, y: 125 };
    }
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return {
      x: (index / (values.length - 1)) * 1000,
      y: 220 - ((value - min) / span) * 180,
    };
  });

  const path = points.length
    ? points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ")
    : "M 0 200 L 1000 200";
  const lastPoint = points[points.length - 1];

  return (
    <div className={`relative w-full ${isMobile ? "h-36" : "h-64"} mt-4`}>
      <svg className="w-full h-full" viewBox="0 0 1000 250" preserveAspectRatio="none">
        <line x1="0" y1="62.5" x2="1000" y2="62.5" stroke="#e5e7eb" strokeWidth="1" />
        <line x1="0" y1="125" x2="1000" y2="125" stroke="#e5e7eb" strokeWidth="1" />
        <line x1="0" y1="187.5" x2="1000" y2="187.5" stroke="#e5e7eb" strokeWidth="1" />

        <path
          d={path}
          fill="none"
          stroke="#4B662C"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {lastPoint && <circle cx={lastPoint.x} cy={lastPoint.y} r="6" fill="#4B662C" />}
      </svg>
    </div>
  );
};

export const WeightDynamicsPage = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [dynamics, setDynamics] = useState(null);
  const [summary, setSummary] = useState(null);
  const [user, setUser] = useState(null);
  const [newWeight, setNewWeight] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const navigate = useNavigate();
  const today = todayISO();

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        const [profileData, dynamicsData, summaryData, userData] = await Promise.all([
          getHealthProfile(),
          getDynamics({ startDate: shiftISODate(-29), endDate: today }).catch(() => null),
          getSummaryStats(30).catch(() => null),
          getCurrentUser().catch(() => null),
        ]);

        if (cancelled) {
          return;
        }
        if (!profileData) {
          navigate("/onboarding", { replace: true });
          return;
        }

        setProfile(profileData);
        setDynamics(dynamicsData);
        setSummary(summaryData);
        setUser(userData);
      } catch (err) {
        console.error(err);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [navigate, today, refreshKey]);

  const weightEntries = (dynamics?.days || [])
    .filter((day) => day.weight != null)
    .map((day) => ({ date: day.sheet_date, weight: round1(day.weight) }));

  const latestEntry = weightEntries[weightEntries.length - 1];
  const currentWeight = latestEntry
    ? latestEntry.weight
    : profile
      ? round1(profile.weight)
      : 0;
  const averageWeight =
    dynamics?.average_weight != null
      ? round1(dynamics.average_weight)
      : weightEntries.length
        ? round1(weightEntries.reduce((sum, item) => sum + item.weight, 0) / weightEntries.length)
        : null;
  const weightDiff = summary?.weight_diff != null ? round1(summary.weight_diff) : null;

  const weekEntries = weightEntries.filter((item) => item.date >= shiftISODate(-6));
  const weekDiff =
    weekEntries.length >= 2
      ? round1(weekEntries[weekEntries.length - 1].weight - weekEntries[0].weight)
      : null;

  const history = [...weightEntries].reverse().map((item) => ({
    id: item.date,
    date: formatDayMonth(item.date),
    weight: `${item.weight} кг`,
  }));

  const chartValues = weightEntries.map((item) => item.weight);
  const chartStart = dynamics?.start_date || shiftISODate(-29);

  const spanDays =
    weightEntries.length >= 2
      ? Math.max(
          1,
          Math.round(
            (new Date(`${weightEntries[weightEntries.length - 1].date}T00:00:00`) -
              new Date(`${weightEntries[0].date}T00:00:00`)) /
              86400000
          )
        )
      : 0;
  const weeklyRate =
    spanDays > 0
      ? round1(
          ((weightEntries[weightEntries.length - 1].weight - weightEntries[0].weight) / spanDays) * 7
        )
      : null;

  const formatDiff = (value) => `${value > 0 ? "+" : ""}${value} кг`;
  const progressLabel =
    weightDiff === null
      ? "Нет данных"
      : weightDiff < 0
        ? "Снижение веса"
        : weightDiff > 0
          ? "Набор веса"
          : "Без изменений";

  const handleAddWeight = async () => {
    const weight = Number(newWeight);

    if (!Number.isFinite(weight) || weight <= 0) {
      setSaveError("Укажите корректный вес больше 0");
      return;
    }

    setIsLoading(true);
    setSaveError("");

    try {
      await updateHealthProfile({ weight });
      await saveWeightForDate(today, weight);
      setNewWeight("");
      setIsModalOpen(false);
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isDesktop) {
    return (
      <div className="flex min-h-screen items-start relative bg-[#f7fbf2]" data-m3-mode="green-LT" data-shape-mode="baseline">
        <Sidebar isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

        <div className="flex flex-col items-start relative flex-1 grow">
          <header className="flex h-[88px] items-center gap-3 pl-8 pr-10 py-0 relative self-stretch w-full border-b border-[#c1c9be]">
            <div className="flex-1 flex flex-col items-start justify-center">
              <h1 className="font-m3-headline-large text-[#181d18] truncate">
                Динамика веса
              </h1>
              <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">
                {latestEntry
                  ? `Последнее измерение ${formatDayMonth(latestEntry.date)}`
                  : "Нет взвешиваний"}
              </p>
            </div>

            <div className="inline-flex h-12 items-center justify-center relative">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex bg-lightgreen-adarkorange rounded-[100px] flex-col items-center justify-center relative overflow-hidden transition-opacity hover:opacity-90"
              >
                <span className="inline-flex items-center justify-center gap-2 px-4 py-2.5">
                  <IconAddRecord className="!relative !w-5 !h-5" />
                  <span className="font-m3-label-large text-white whitespace-nowrap">
                    Добавить запись
                  </span>
                </span>
              </button>
            </div>

            <button type="button" className="relative w-11 h-11 bg-lightgreen-alightgreen rounded-full overflow-hidden" aria-label="Профиль пользователя">
              <span className="absolute inset-0 flex items-center justify-center text-lightgreen-adarkgreen text-base font-medium">
                {(user?.login || "П").charAt(0).toUpperCase()}
              </span>
            </button>
          </header>

          <main className="flex-col items-start gap-6 p-10 self-stretch w-full flex relative">
            <div className="self-stretch inline-flex justify-start items-start gap-5">
              <div className="flex-1 relative rounded-2xl flex justify-start items-start">
                <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                  <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                    <div className="self-stretch text-lightgreen-adarkgreen text-sm font-normal font-inter leading-5">
                      Текущий вес
                    </div>
                    <div className="self-stretch text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-10">
                      {currentWeight} кг
                    </div>
                    <div className="self-stretch text-lightgreen-adarkgreen text-xs font-normal font-inter leading-5">
                      {weekDiff === null ? "Нет данных за неделю" : `${formatDiff(weekDiff)} с прошлой недели`}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 relative rounded-2xl flex justify-start items-start">
                <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                  <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                    <div className="self-stretch text-lightgreen-adarkgreen text-sm font-normal font-inter leading-5">Среднее за 30 дней</div>
                    <div className="self-stretch text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-10">
                      {averageWeight !== null ? `${averageWeight} кг` : "—"}
                    </div>
                    <div className="self-stretch text-lightgreen-adarkgreen text-xs font-normal font-inter leading-5">
                      По данным взвешиваний
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 relative rounded-2xl flex justify-start items-start">
                <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
                <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                  <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                    <div className="self-stretch text-lightgreen-adarkgreen text-sm font-normal font-inter leading-5">Изменение за 30 дней</div>
                    <div className="self-stretch text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-10">
                      {weightDiff !== null ? formatDiff(weightDiff) : "—"}
                    </div>
                    <div className="self-stretch text-lightgreen-adarkgreen text-xs font-normal font-inter leading-5">{progressLabel}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="self-stretch inline-flex justify-start items-start gap-8 overflow-hidden">
              <div className="flex-1 inline-flex flex-col justify-start items-start gap-4 overflow-hidden">
                <div className="w-80 h-12 inline-flex justify-center items-center bg-white rounded-full border border-[#c1c9be] overflow-hidden">
                  <button className="flex-1 h-full bg-lightgreen-alightorange text-lightgreen-adarkgreen text-sm font-medium font-roboto flex justify-center items-center gap-2 border-r border-[#c1c9be]">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    30 дней
                  </button>
                  <button className="flex-1 h-full text-[#181d18] text-sm font-medium font-roboto flex justify-center items-center border-r border-[#c1c9be] hover:bg-black/5">14 дней</button>
                  <button className="flex-1 h-full text-[#181d18] text-sm font-medium font-roboto flex justify-center items-center hover:bg-black/5">выбрать ▼</button>
                </div>

                <div className="self-stretch p-6 bg-[#f1f5ec] rounded-2xl flex flex-col justify-start items-start gap-3 overflow-hidden">
                  <div className="text-[#181d18] text-sm font-normal font-inter">График за последние 30 дней</div>
                  <WeightChart isMobile={false} values={chartValues} />
                  <div className="self-stretch inline-flex justify-between items-start overflow-hidden mt-2">
                    <div className="text-lightgreen-adarkgreen text-xs font-normal font-inter">{formatDayMonth(chartStart)}</div>
                    <div className="text-lightgreen-adarkgreen text-xs font-normal font-inter">Сегодня</div>
                  </div>
                </div>
              </div>

              <div className="w-96 inline-flex flex-col justify-start items-start gap-4">
                <div className="self-stretch text-[#181d18] text-2xl font-normal font-roboto leading-8">История взвешиваний</div>
                
                <div className="self-stretch rounded-2xl border border-[#c1c9be] flex flex-col justify-start items-start overflow-hidden bg-white">
                  {history.map((item) => (
                    <div key={item.id} className="self-stretch pl-4 inline-flex justify-start items-center overflow-hidden border-b border-[#c1c9be]/30 last:border-0">
                      <div className="w-8 h-8 rounded-full bg-lightgreen-alightgreen flex items-center justify-center mr-3">
                        <img src={scalesIcon} alt="" className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-h-[52px] flex flex-col justify-center items-start overflow-hidden">
                        <div className="self-stretch px-4 py-2.5 rounded-xl inline-flex justify-start items-center gap-3">
                          <div className="flex-1 inline-flex flex-col justify-start items-start">
                            <div className="self-stretch text-[#181d18] text-base font-normal font-inter">{item.date}</div>
                          </div>
                          <div className="min-h-7 inline-flex flex-col justify-center items-start gap-1">
                            <div className="text-right text-gray-500 text-sm font-medium font-roboto leading-5 tracking-tight">{item.weight}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {history.length === 0 && (
                    <div className="self-stretch px-4 py-4 text-center text-gray-500 text-sm font-inter">
                      Пока нет взвешиваний
                    </div>
                  )}
                </div>

                <div className="self-stretch relative rounded-2xl inline-flex justify-start items-start mt-2">
                  <div className="w-full h-full absolute bg-lightgreen-alightgreen rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-5 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch text-lightgreen-adarkgreen text-s font-normal font-inter leading-5">Прогноз</div>
                      <div className="self-stretch text-lightgreen-adarkgreen text-sm font-normal font-inter leading-5">
                        {weeklyRate === null
                          ? "Недостаточно данных для прогноза."
                          : weeklyRate === 0
                            ? "Вес стабилен при текущем темпе."
                            : `Средний темп: ${formatDiff(weeklyRate)} в неделю.`}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </div>

        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setIsModalOpen(false); }}>
            <div className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-[#181d18] text-xl font-m3-headline-large mb-4">Новое взвешивание</h2>
              <label className="block text-gray-500 text-xs mb-1">Вес (кг)</label>
              <input
                type="number"
                step="0.1"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                placeholder={currentWeight}
                className="w-full bg-[#f1f5ec] rounded-xl px-4 py-3 text-base text-[#181d18] outline-none mb-4"
              />
              {saveError && (
                <div className="text-red-500 text-xs font-inter mb-3">{saveError}</div>
              )}
              <div className="flex gap-3">
                <button onClick={() => setIsModalOpen(false)} className="flex-1 py-2 rounded-xl border border-[#c1c9be] text-[#181d18]">Отмена</button>
                <button onClick={handleAddWeight} disabled={isLoading} className="flex-1 py-2 rounded-xl bg-lightgreen-adarkgreen text-white disabled:opacity-50">
                  {isLoading ? "Сохранение..." : "Сохранить"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#f7fbf2] flex flex-col">
      <div className="flex-1 px-5 pt-4 pb-2 overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <button type="button" className="w-10 h-10 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="text-[#181d18] text-xl font-normal font-roboto leading-7">Динамика веса</div>
          <div className="w-10" />
        </div>

        <div className="w-full p-4 bg-lightgreen-alightgreen rounded-2xl flex justify-between items-center mb-4">
          <div className="flex flex-col gap-1">
            <div className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Текущий вес</div>
            <div className="text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-9">{currentWeight} кг</div>
          </div>
          <button onClick={() => setIsModalOpen(true)} className="h-10 px-3 bg-lightgreen-adarkgreen rounded-[100px] flex justify-center items-center text-white text-sm font-medium font-roboto">
            Добавить запись
          </button>
        </div>

        <div className="w-full p-4 bg-[#f1f5ec] rounded-2xl flex flex-col gap-3 mb-4">
          <div className="text-[#181d18] text-sm font-bold font-inter">График за последние 30 дней</div>
          <WeightChart isMobile={true} values={chartValues} />
          <div className="w-full flex justify-between items-start">
            <div className="text-gray-500 text-xs font-normal font-inter">{formatDayMonth(chartStart)}</div>
            <div className="text-gray-500 text-xs font-normal font-inter">Сегодня</div>
          </div>
        </div>

        <div className="text-[#181d18] text-2xl font-normal font-roboto leading-8 mb-3">История взвешиваний</div>

        <div className="w-full rounded-2xl border border-[#c1c9be] flex flex-col overflow-hidden bg-white">
          {history.map((item) => (
            <div key={item.id} className="w-full px-4 py-2.5 flex items-center justify-between border-b border-[#c1c9be]/30 last:border-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-lightgreen-alightgreen flex items-center justify-center shrink-0">
                  <img src={scalesIcon} alt="" className="w-4 h-4" />
                </div>
                <span className="text-[#181d18] text-base font-semibold font-inter">{item.date}</span>
              </div>
              <span className="text-gray-500 text-sm font-medium font-roboto">{item.weight}</span>
            </div>
          ))}

          {history.length === 0 && (
            <div className="w-full px-4 py-4 text-center text-gray-500 text-sm font-inter">
              Пока нет взвешиваний
            </div>
          )}
        </div>
      </div>

      <div className="w-full bg-white border-t border-[#c1c9be] flex flex-col">
        <div className="w-full h-16 flex justify-center items-center">
          <Link to="/home" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center"><img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" /></div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Главная</span>
          </Link>
          <Link to="/food-diary" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center"><img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" /></div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Дневник</span>
          </Link>
          <Link to="/workouts" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 flex justify-center items-center"><img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" /></div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Тренировки</span>
          </Link>
          <Link to="/weight" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 bg-lightgreen-alightgreen rounded-2xl flex justify-center items-center"><img src={bottomIcon} alt="" className="w-6 h-6" /></div>
            <span className="text-lightgreen-adarkgreen text-xs font-medium font-roboto">Вес</span>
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

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setIsModalOpen(false); }}>
          <div className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-[#181d18] text-xl font-m3-headline-large mb-4">Новое взвешивание</h2>
            <label className="block text-gray-500 text-xs mb-1">Вес (кг)</label>
            <input
              type="number"
              step="0.1"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder={currentWeight}
              className="w-full bg-[#f1f5ec] rounded-xl px-4 py-3 text-base text-[#181d18] outline-none mb-4"
            />
            <div className="flex gap-3">
              <button onClick={() => setIsModalOpen(false)} className="flex-1 py-2 rounded-xl border border-[#c1c9be] text-[#181d18]">Отмена</button>
              <button onClick={handleAddWeight} disabled={isLoading} className="flex-1 py-2 rounded-xl bg-lightgreen-adarkgreen text-white disabled:opacity-50">
                {isLoading ? "Сохранение..." : "Сохранить"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WeightDynamicsPage;