import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import { getDiaryDay, getHealthProfile } from "../api/diary";
import { getCurrentUser } from "../api/auth";
import {
  formatDayMonth,
  formatShortDate,
  localDateFromTimestamp,
  round0,
  round1,
  todayISO,
} from "../utils/date";
import Sidebar from "./Sidebar";
import { IconAddRecord } from "../assets/IconAddRecord";
import categoryIcon from "../assets/Category-icon.svg";
import bottomIcon from "../assets/mobile_bottom.svg";

export const FoodDiaryPage = () => {
  const [isRecordDialogOpen, setIsRecordDialogOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const [diaryData, setDiaryData] = useState(null);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const today = todayISO();

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        const [profileData, diary, userData] = await Promise.all([
          getHealthProfile(),
          getDiaryDay(today).catch(() => null),
          getCurrentUser().catch(() => null),
        ]);

        if (!cancelled) {
          setProfile(profileData);
          setDiaryData(diary);
          setUser(userData);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [today]);

  const closeDialog = () => setIsRecordDialogOpen(false);

  const targetCalories = profile
    ? round0((Number(profile.min_target_calories) + Number(profile.max_target_calories)) / 2)
    : 2000;
  const targetProteins = profile ? round0(profile.target_proteins) : 120;
  const targetFats = profile ? round0(profile.target_fats) : 65;
  const targetCarbs = profile ? round0(profile.target_carbs) : 220;

  const entries = diaryData?.entries || [];
  const meals = entries.map((entry) => ({
    id: entry.id,
    name: entry.title,
    weight: entry.quantity_grams != null ? `${round0(entry.quantity_grams)} г` : "—",
    calories: `${round0(entry.calories)} ккал`,
    macros: `б: ${round1(entry.proteins)} ж: ${round1(entry.fats)} у: ${round1(entry.carbs)}`,
  }));

  const mealGroups = [
    { title: "Завтрак", share: 0.3, from: 0, to: 11 },
    { title: "Обед", share: 0.4, from: 11, to: 16 },
    { title: "Ужин", share: 0.3, from: 16, to: 24 },
  ].map((group) => {
    const items = entries.filter((entry) => {
      const hour = localDateFromTimestamp(entry.created_at).getHours();
      return hour >= group.from && hour < group.to;
    });
    const total = items.reduce((sum, entry) => sum + Number(entry.calories || 0), 0);

    return {
      title: group.title,
      total: round0(total),
      goal: round0(targetCalories * group.share),
      items,
    };
  });

  const totalCalories = diaryData ? round0(diaryData.total_calories) : 0;
  const totalProteins = diaryData ? round1(diaryData.total_proteins) : 0;
  const totalFats = diaryData ? round1(diaryData.total_fats) : 0;
  const totalCarbs = diaryData ? round1(diaryData.total_carbs) : 0;
  const percent = targetCalories
    ? Math.min(100, Math.round((totalCalories / targetCalories) * 100))
    : 0;
  const avatarLetter = (user?.login || "П").charAt(0).toUpperCase();

  if (isDesktop) {
    return (
      <>
        <div className="flex min-h-screen items-start relative bg-[#f7fbf2]" data-m3-mode="green-LT" data-shape-mode="baseline">
          <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />

          <div className="flex flex-col items-start relative flex-1 grow">
            <header className="flex h-[88px] items-center gap-3 pl-8 pr-10 py-0 relative self-stretch w-full border-b border-[#c1c9be]">
              <div className="flex-1 flex flex-col items-start justify-center">
                <h1 className="font-m3-headline-large text-[#181d18] truncate">
                  Дневник питания
                </h1>
                <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">
                  Сегодня, {formatDayMonth(today)}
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
                      Добавить продукт
                    </span>
                  </span>
                </button>
              </div>

              <button type="button" className="relative w-11 h-11 bg-lightgreen-alightgreen rounded-full overflow-hidden focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen focus-visible:ring-offset-2" aria-label="Профиль пользователя">
                <span className="absolute inset-0 flex items-center justify-center text-lightgreen-adarkgreen text-base font-medium">
                  {avatarLetter}
                </span>
              </button>
            </header>

            <main className="flex-col items-start gap-6 p-10 self-stretch w-full flex relative">
              <div className="flex items-center gap-3 w-[520px] h-12 border-b border-[#c1c9be] pb-2">
                <span className="text-lightgreen-adarkgreen text-base font-normal font-inter">▶</span>
                <span className="text-black text-base font-normal font-inter">{formatShortDate(today)}</span>
                <span className="text-lightgreen-adarkgreen text-xs font-normal font-inter">•</span>
                <span className="text-black text-base font-normal font-inter">{totalCalories} ккал</span>
              </div>

              <div className="self-stretch inline-flex justify-start items-start gap-8 overflow-hidden">
                <div className="flex-1 inline-flex flex-col justify-start items-start gap-5 overflow-hidden">
                  <div className="self-stretch bg-[#f1f5ec] rounded-2xl outline outline-1 outline-offset-[-1px] outline-[#c1c9be] flex flex-col justify-start items-start overflow-hidden">
                    <div className="self-stretch p-4 bg-lightgreen-alightorange inline-flex justify-between items-start overflow-hidden">
                      <div className="text-black text-base font-bold font-inter">Итого за сегодня</div>
                      <div className="justify-start">
                        <span className="text-[#181d18] text-sm font-semibold font-inter">{totalCalories} </span>
                        <span className="text-lightgreen-adarkgreen text-xs font-normal font-inter">/ {targetCalories} ккал</span>
                      </div>
                    </div>

                    {meals.map((meal) => (
                      <div key={meal.id} className="self-stretch pl-4 inline-flex justify-start items-center overflow-hidden border-b border-[#c1c9be]/30 last:border-0">
                        <img src={categoryIcon} alt="" className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <div className="flex-1 min-h-[52px] flex flex-col justify-center items-start overflow-hidden">
                          <div className="self-stretch px-4 py-2.5 rounded-xl inline-flex justify-start items-center gap-3">
                            <div className="flex-1 inline-flex flex-col justify-start items-start">
                              <div className="self-stretch flex flex-col justify-start items-start gap-[3px] overflow-hidden">
                                <div className="self-stretch text-[#181d18] text-base font-normal font-inter">{meal.name}</div>
                                <div className="self-stretch text-lightgreen-adarkgreen text-xs font-normal font-inter leading-4">
                                  {meal.weight} / {meal.calories}
                                </div>
                              </div>
                            </div>
                            <div className="min-h-7 inline-flex flex-col justify-center items-start gap-1">
                              <div className="text-right text-gray-500 text-sm font-medium font-roboto leading-5 tracking-tight">
                                {meal.macros}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}

                    {meals.length === 0 && (
                      <div className="self-stretch p-4 text-sm text-gray-500 font-inter">
                        Пока нет записей за сегодня
                      </div>
                    )}
                  </div>

                  <button type="button" onClick={() => setIsRecordDialogOpen(true)} className="self-stretch h-12 inline-flex justify-center items-center">
                    <div className="flex-1 bg-lightgreen-adarkgreen rounded-[100px] inline-flex flex-col justify-center items-center overflow-hidden hover:opacity-90 transition-opacity">
                      <div className="self-stretch px-4 py-2.5 inline-flex justify-center items-center gap-2">
                        <IconAddRecord className="!relative !w-5 !h-5" />
                        <span className="text-white text-sm font-medium font-roboto leading-5 tracking-tight">
                          Добавить продукт
                        </span>
                      </div>
                    </div>
                  </button>
                </div>

                <div className="w-96 inline-flex flex-col justify-start items-start">
                  <div className="self-stretch relative rounded-2xl inline-flex justify-start items-start">
                    <div className="w-full h-full absolute bg-lightgreen-alightgreen rounded-xl overflow-hidden" />
                    <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                      <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                        <div className="self-stretch text-[#181d18] text-2xl font-normal font-roboto leading-8">
                          Итого за день
                        </div>
                        <div className="text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-10">
                          {totalCalories} ккал
                        </div>
                        <div className="self-stretch text-lightgreen-adarkgreen text-sm font-normal font-inter leading-5">
                          из {targetCalories} ккал · {percent}%
                        </div>

                        <div className="self-stretch inline-flex justify-between items-center mt-2">
                          <div className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Белки</div>
                          <div className="text-lightgreen-adarkgreen text-sm font-semibold font-inter">{totalProteins} / {targetProteins} г</div>
                        </div>
                        <div className="self-stretch inline-flex justify-between items-center">
                          <div className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Жиры</div>
                          <div className="text-lightgreen-adarkgreen text-sm font-semibold font-inter">{totalFats} / {targetFats} г</div>
                        </div>
                        <div className="self-stretch inline-flex justify-between items-center">
                          <div className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Углеводы</div>
                          <div className="text-lightgreen-adarkgreen text-sm font-semibold font-inter">{totalCarbs} / {targetCarbs} г</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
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
                    Добавить продукт
                  </h2>
                  <p className="mt-2 text-sm text-lightgreen-adarkgreen">
                    Найдите продукт в базе или добавьте свой.
                  </p>
                </div>
                <button type="button" onClick={closeDialog} className="rounded-full px-2 py-1 text-xl text-lightgreen-adarkgreen focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen" aria-label="Закрыть окно">
                  ×
                </button>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <input type="text" placeholder="Поиск продукта..." className="w-full bg-[#f1f5ec] rounded-xl px-4 py-3 text-sm text-[#181d18] outline-none focus:ring-2 focus:ring-lightgreen-adarkgreen" />
                <Link to="/food-diary/add" onClick={closeDialog} className="w-full rounded-xl bg-lightgreen-alightorange px-4 py-3 text-center text-sm font-medium text-black transition-colors hover:opacity-90 block">
                  Создать свой продукт
                </Link>
              </div>
            </section>
          </div>
        )}
      </>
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
          <div className="text-[#181d18] text-xl font-normal font-roboto leading-7">Сегодня, {formatDayMonth(today)}</div>
          <div className="w-10" />
        </div>

        <div className="flex flex-col gap-4">
          {mealGroups.map((meal, idx) => (
            <div key={idx} className="bg-[#f1f5ec] rounded-2xl border border-[#c1c9be] flex flex-col overflow-hidden">
              <div className="p-4 bg-lightgreen-alightorange flex justify-between items-center">
                <div className="text-[#181d18] text-base font-bold font-inter">{meal.title}</div>
                <div>
                  <span className="text-[#181d18] text-sm font-semibold font-inter">{meal.total} </span>
                  <span className="text-gray-500 text-xs font-normal font-inter">/ {meal.goal} ккал</span>
                </div>
              </div>
              
              {meal.items.length > 0 ? (
                meal.items.map((item, i) => (
                  <div key={i} className="px-4 py-2.5 flex items-center gap-3 border-b border-[#c1c9be]/30 last:border-0">
                    <img src={categoryIcon} alt="" className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <div className="flex-1 flex flex-col gap-[3px]">
                      <div className="text-[#181d18] text-base font-semibold font-inter">{item.title}</div>
                      <div className="text-gray-500 text-xs font-normal font-inter">
                        {item.quantity_grams != null ? `${round0(item.quantity_grams)} г` : "—"}
                      </div>
                    </div>
                    <div className="text-right text-gray-500 text-sm font-medium font-roboto">
                      {round0(item.calories)} ккал
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 flex justify-center items-center">
                  <span className="text-gray-500 text-sm font-normal font-inter">Нет добавленных продуктов</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 p-4 bg-lightgreen-adarkgreen rounded-2xl flex justify-between items-center">
          <div className="text-white text-base font-semibold font-inter">Всего за день</div>
          <div className="text-white text-base font-bold font-inter">{totalCalories} ккал</div>
        </div>
      </div>

      <div className="w-full bg-white border-t border-[#c1c9be] flex flex-col relative">
        <button onClick={() => setIsRecordDialogOpen(true)} className="absolute -top-6 right-5 w-12 h-12 bg-lightgreen-adarkorange rounded-2xl shadow-lg flex items-center justify-center z-10">
          <IconAddRecord className="!relative !w-6 !h-6" />
        </button>

        <div className="w-full h-16 flex justify-center items-center mt-2">
          <Link to="/home" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-8 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Главная</span>
          </Link>
          <Link to="/food-diary" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-14 h-8 bg-lightgreen-alightgreen rounded-2xl flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6" />
            </div>
            <span className="text-lightgreen-adarkgreen text-xs font-medium font-roboto">Дневник</span>
          </Link>
          <Link to="/workouts" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-8 h-8 flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6 opacity-50" />
            </div>
            <span className="text-gray-500 text-xs font-medium font-roboto">Тренировки</span>
          </Link>
          <Link to="/weight" className="flex-1 self-stretch py-1.5 flex flex-col justify-center items-center gap-1">
            <div className="w-8 h-8 flex justify-center items-center">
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

      {isRecordDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog(); }}>
          <section className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="record-dialog-title-mobile">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="record-dialog-title-mobile" className="font-m3-headline-large text-[#181d18] text-xl">
                  Добавить продукт
                </h2>
                <p className="mt-2 text-sm text-lightgreen-adarkgreen">
                  Найдите продукт в базе или добавьте свой.
                </p>
              </div>
              <button type="button" onClick={closeDialog} className="rounded-full px-2 py-1 text-xl text-lightgreen-adarkgreen" aria-label="Закрыть окно">
                ×
              </button>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <input type="text" placeholder="Поиск продукта..." className="w-full bg-[#f1f5ec] rounded-xl px-4 py-3 text-sm text-[#181d18] outline-none" />
              <Link to="/food-diary/add" onClick={closeDialog} className="w-full rounded-xl bg-lightgreen-alightorange px-4 py-3 text-center text-sm font-medium text-black transition-colors hover:opacity-90 block">
                Создать свой продукт
              </Link>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default FoodDiaryPage;