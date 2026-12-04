import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import { addEntry, getDiaryDay, getHealthProfile } from "../api/diary";
import { getCurrentUser } from "../api/auth";
import { formatTime, formatWeekdayDayMonth, localDateFromTimestamp, round0, todayISO } from "../utils/date";
import Sidebar from "./Sidebar";
import bottomIcon from "../assets/mobile_bottom.svg";

const CHART_HOURS = [6, 8, 10, 12, 14, 16, 18, 20, 22];

const WaterConsumptionChart = ({ data }) => {
  const maxValue = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className="w-full rounded-xl flex justify-start items-start overflow-hidden">
      <div className="w-full p-6 flex flex-col justify-start items-start gap-4">
        <div className="w-full flex justify-between items-start overflow-hidden">
          <div className="flex-1 text-[#181d18] text-2xl font-normal font-roboto leading-8">Ритм потребления воды</div>
          <div className="text-lightgreen-adarkgreen text-xs font-normal font-inter">Сегодня</div>
        </div>
        <div className="w-full h-48 flex justify-start items-end gap-4 mt-4">
          {data.map((item) => (
            <div key={item.hour} className="flex-1 flex flex-col justify-start items-center gap-2">
              <div
                className={`w-full rounded-lg ${
                  item.value > 0 && item.value === maxValue
                    ? "bg-lightgreen-adarkgreen"
                    : "bg-lightgreen-alightgreen"
                }`}
                style={{ height: `${Math.max(4, Math.round((item.value / maxValue) * 140))}px` }}
                title={`${item.value} мл`}
              />
              <div className="text-lightgreen-adarkgreen text-xs font-normal font-inter">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const WaterBalancePage = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [profile, setProfile] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [user, setUser] = useState(null);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const today = todayISO();

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        const [profileData, sheetData, userData] = await Promise.all([
          getHealthProfile(),
          getDiaryDay(today).catch(() => null),
          getCurrentUser().catch(() => null),
        ]);

        if (!cancelled) {
          setProfile(profileData);
          setSheet(sheetData);
          setUser(userData);
        }
      } catch (err) {
        console.error("Не удалось загрузить данные о воде", err);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [today]);

  const waterEntries = (sheet?.entries || []).filter(
    (entry) => entry.product_type === "beverages" && Number(entry.water) > 0
  );
  const currentWater = sheet ? round0(Number(sheet.total_water) * 1000) : 0;
  const goal = profile ? round0(Number(profile.target_water) * 1000) : 2000;
  const percent = goal ? Math.min(100, Math.round((currentWater / goal) * 100)) : 0;
  const remaining = Math.max(goal - currentWater, 0);

  const history = [...waterEntries]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((entry) => ({
      id: entry.id,
      time: formatTime(entry.created_at),
      amount: `+${round0(Number(entry.water) * 1000)} мл`,
    }));

  const chartData = CHART_HOURS.map((hour) => {
    const value = waterEntries
      .filter((entry) => {
        const entryHour = localDateFromTimestamp(entry.created_at).getHours();
        return entryHour >= hour && entryHour < hour + 2;
      })
      .reduce((sum, entry) => sum + Number(entry.water) * 1000, 0);

    return { hour, label: `${hour}:00`, value: round0(value) };
  });

  const handleAddWater = async (amount) => {
    if (isAdding) {
      return;
    }

    setIsAdding(true);
    setError("");

    try {
      await addEntry(today, {
        name: "Вода",
        description: "Вода",
        product_type: "beverages",
        quantity_grams: amount,
        calories: 0,
      });
      const updatedSheet = await getDiaryDay(today);
      setSheet(updatedSheet);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsAdding(false);
    }
  };

  if (isDesktop) {
    return (
      <div className="flex min-h-screen items-start relative bg-[#f7fbf2]" data-m3-mode="green-LT" data-shape-mode="baseline">
        <Sidebar isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

        <div className="flex flex-col items-start relative flex-1 grow">
          <header className="flex h-[88px] items-center gap-3 pl-8 pr-10 py-0 relative self-stretch w-full border-b border-[#c1c9be]">
            <div className="flex-1 flex flex-col items-start justify-center">
              <h1 className="font-m3-headline-large text-[#181d18] truncate">Баланс воды</h1>
              <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">{formatWeekdayDayMonth(today)}</p>
            </div>
            <button type="button" className="relative w-11 h-11 bg-lightgreen-alightgreen rounded-full overflow-hidden" aria-label="Профиль пользователя">
              <span className="absolute inset-0 flex items-center justify-center text-lightgreen-adarkgreen text-base font-medium">
                {(user?.login || "П").charAt(0).toUpperCase()}
              </span>
            </button>
          </header>

          <main className="flex-col items-start gap-6 p-10 self-stretch w-full flex relative">
            {error && <div className="self-stretch text-red-500 text-sm font-inter">{error}</div>}
            <div className="self-stretch relative rounded-2xl inline-flex justify-start items-start">
              <div className="w-full h-full absolute bg-lightgreen-alightgreen rounded-xl overflow-hidden" />
              <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                <div className="flex-1 p-8 inline-flex flex-col justify-start items-start gap-4">
                  <div className="self-stretch inline-flex justify-start items-center gap-12">
                    <div className="relative flex items-center justify-center w-[220px] h-[220px] rounded-full shrink-0">
                      <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(var(--lightgreen-adarkorange) 0% ${100-percent}%, var(--lightgreen-adarkgreen) ${100-percent}% 100%)` }} />
                      <div className="absolute inset-[32px] bg-lightgreen-alightgreen rounded-full flex flex-col items-center justify-center">
                        <div className="text-[#181d18] text-xl font-normal font-inter mb-1">{currentWater} / {goal}</div>
                        <div className="text-lightgreen-adarkgreen text-sm font-normal font-inter">мл выпито</div>
                      </div>
                    </div>

                    <div className="flex-1 inline-flex flex-col justify-start items-start gap-4">
                      <div className="text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-10">{percent}% дневной цели</div>
                      <div className="self-stretch text-lightgreen-adarkgreen text-base font-normal font-inter leading-6">
                        {remaining > 0 ? `Осталось выпить ${remaining} мл.` : "Вы достигли цели!"} Дневная цель — {goal} мл.
                      </div>
                      <div className="self-stretch inline-flex items-start gap-3 mt-2">
                        <button onClick={() => handleAddWater(100)} disabled={isAdding} className="h-12 flex justify-center items-center hover:opacity-90 transition-opacity disabled:opacity-50">
                          <div className="bg-lightgreen-adarkgreen rounded-[100px] px-6 py-2.5 flex justify-center items-center">
                            <span className="text-white text-sm font-medium font-roboto leading-5 tracking-tight">+100 мл</span>
                          </div>
                        </button>
                        <button onClick={() => handleAddWater(250)} disabled={isAdding} className="h-12 flex justify-center items-center hover:opacity-90 transition-opacity disabled:opacity-50">
                          <div className="bg-lightgreen-adarkgreen rounded-[100px] px-6 py-2.5 flex justify-center items-center">
                            <span className="text-white text-sm font-medium font-roboto leading-5 tracking-tight">+250 мл</span>
                          </div>
                        </button>
                        <button onClick={() => handleAddWater(500)} disabled={isAdding} className="h-12 flex justify-center items-center hover:opacity-90 transition-opacity disabled:opacity-50">
                          <div className="bg-lightgreen-adarkgreen rounded-[100px] px-6 py-2.5 flex justify-center items-center">
                            <span className="text-white text-sm font-medium font-roboto leading-5 tracking-tight">+500 мл</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="self-stretch relative rounded-2xl inline-flex justify-start items-start">
              <div className="w-full h-full absolute bg-[#f1f5ec] rounded-xl overflow-hidden" />
              <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                <WaterConsumptionChart data={chartData} />
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#f7fbf2] flex flex-col">
      <div className="flex-1 px-5 pt-4 pb-2 overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <button type="button" className="w-10 h-10 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <div className="text-[#181d18] text-xl font-normal font-roboto leading-7">Баланс воды</div>
          <div className="w-10" />
        </div>

        <div className="flex flex-col items-center gap-5">
          <div className="relative w-44 h-44 flex items-center justify-center rounded-full shrink-0">
            <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(var(--lightgreen-adarkorange) 0% ${100-percent}%, var(--lightgreen-adarkgreen) ${100-percent}% 100%)` }} />
            <div className="absolute inset-[16px] bg-[#f7fbf2] rounded-full flex flex-col items-center justify-center">
              <div className="text-[#181d18] text-base font-bold font-inter">{currentWater} / {goal}</div>
              <div className="text-gray-500 text-sm font-normal font-inter">мл выпито</div>
            </div>
          </div>

          <div className="w-full flex flex-col gap-3">
            <div className="text-[#181d18] text-2xl font-normal font-roboto leading-8">Быстрое добавление</div>
            <div className="flex gap-2.5">
              <button onClick={() => handleAddWater(100)} disabled={isAdding} className="flex-1 h-12 bg-lightgreen-adarkgreen rounded-[100px] flex justify-center items-center text-white text-sm font-medium font-roboto disabled:opacity-50">+100 мл</button>
              <button onClick={() => handleAddWater(250)} disabled={isAdding} className="flex-1 h-12 bg-lightgreen-adarkgreen rounded-[100px] flex justify-center items-center text-white text-sm font-medium font-roboto disabled:opacity-50">+250 мл</button>
              <button onClick={() => handleAddWater(500)} disabled={isAdding} className="flex-1 h-12 bg-lightgreen-adarkgreen rounded-[100px] flex justify-center items-center text-white text-sm font-medium font-roboto disabled:opacity-50">+500 мл</button>
            </div>
          </div>

          <div className="w-full flex flex-col gap-3 mt-2">
            <div className="text-[#181d18] text-2xl font-normal font-roboto leading-8">История за сегодня</div>
            <div className="w-full rounded-2xl border border-[#c1c9be] flex flex-col overflow-hidden bg-white">
              {history.map((item) => (
                <div key={item.id} className="w-full px-4 py-2.5 flex items-center justify-between border-b border-[#c1c9be]/30 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-lightgreen-adarkgreen rounded-full" />
                    </div>
                    <span className="text-[#181d18] text-base font-semibold font-inter">{item.time}</span>
                  </div>
                  <span className="text-gray-500 text-sm font-medium font-roboto">{item.amount}</span>
                </div>
              ))}

              {history.length === 0 && (
                <div className="w-full px-4 py-4 text-center text-gray-500 text-sm font-inter">
                  Пока нет записей о воде
                </div>
              )}
            </div>

            {error && <div className="w-full text-red-500 text-sm font-inter">{error}</div>}
          </div>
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
    </div>
  );
};

export default WaterBalancePage;