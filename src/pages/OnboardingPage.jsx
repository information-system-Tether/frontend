import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import {
  createHealthProfile,
  getHealthProfile,
  updateHealthProfile,
} from "../api/diary";
import { getCurrentUser } from "../api/auth";
import { round0, round1 } from "../utils/date";
import logotype from "../assets/logotype.svg"; 

const activityLabels = {
  1: "Низкий",
  2: "Низкий",
  3: "Умеренный",
  4: "Высокий",
  5: "Высокий",
};

const goalLabels = {
  1: "Снижение веса",
  2: "Набор массы",
  3: "Поддержание веса",
  4: "Поддержание веса",
};

const InputField = ({ label, name, value, onChange, type = "text" }) => (
  <div className="flex-1 h-14 bg-[#e0e4db] rounded-t-md flex flex-col justify-end relative overflow-visible">
    <div className="flex-1 px-4 pt-2 pb-1 flex flex-col justify-center relative">
      <label className="text-gray-500 text-[11px] font-roboto tracking-wide mb-0.5">
        {label}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        className="w-full bg-transparent text-[#181d18] text-base font-roboto outline-none p-0"
      />
    </div>
    <div className="w-full h-[1px] bg-gray-400" />
  </div>
);

const SelectOption = ({ label, value, currentValue, onChange }) => {
  const isSelected = currentValue === value;
  return (
    <button
      type="button"
      onClick={() => onChange(value)}
      className={`flex-1 h-12 px-3 rounded-xl border flex items-center gap-3 transition-colors ${
        isSelected 
          ? "bg-lightgreen-alightgreen border-lightgreen-adarkgreen text-lightgreen-adarkgreen" 
          : "bg-[#f1f5ec] border-[#c1c9be] text-[#181d18] hover:bg-black/5"
      }`}
    >
      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSelected ? "border-lightgreen-adarkgreen" : "border-gray-400"}`}>
        {isSelected && <div className="w-2.5 h-2.5 bg-lightgreen-adarkgreen rounded-full" />}
      </div>
      <span className="text-sm font-medium font-inter">{label}</span>
    </button>
  );
};

export const OnboardingPage = () => {
  const navigate = useNavigate();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  
  const [formData, setFormData] = useState({
    name: "",
    birthDate: "",
    gender: "Мужской",
    height: "",
    weight: "",
    targetWeight: "",
  });

  const [activity, setActivity] = useState("Умеренный");
  const [goal, setGoal] = useState("Снижение веса");
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const [originalGoal, setOriginalGoal] = useState(null);
  const [originalActivity, setOriginalActivity] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        const [userData, profileData] = await Promise.all([
          getCurrentUser().catch(() => null),
          getHealthProfile(),
        ]);

        if (cancelled) {
          return;
        }

        setUser(userData);
        setProfile(profileData);

        if (profileData) {
          const year = new Date().getFullYear() - Number(profileData.age);
          setFormData({
            name: userData?.login || "",
            birthDate: `01.01.${year}`,
            gender: profileData.gender === "m" ? "Мужской" : "Женский",
            height: String(Math.round(Number(profileData.height) * 100)),
            weight: String(round1(profileData.weight)),
            targetWeight: "",
          });
          setActivity(activityLabels[profileData.activity_level] || "Умеренный");
          setGoal(goalLabels[profileData.target_goal] || "Снижение веса");
          setOriginalActivity(profileData.activity_level);
          setOriginalGoal(profileData.target_goal);
        } else if (userData) {
          setFormData((current) => ({ ...current, name: userData.login }));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async () => {
    setError("");
    setIsLoading(true);

    try {
      const year = parseInt(formData.birthDate.split('.')[2], 10);
      const currentYear = new Date().getFullYear();
      const age = currentYear - year;

      if (!Number.isFinite(age) || age < 12 || age > 125) {
        throw new Error("Укажите корректную дату рождения (возраст от 12 до 125 лет)");
      }

      const height = parseFloat(formData.height) / 100;
      const weight = parseFloat(formData.weight);

      if (!Number.isFinite(height) || height <= 0) {
        throw new Error("Укажите корректный рост");
      }
      if (!Number.isFinite(weight) || weight <= 0) {
        throw new Error("Укажите корректный вес");
      }

      const activityMap = {
        "Низкий": 2,
        "Умеренный": 3,
        "Высокий": 4,
      };

      const goalMap = {
        "Снижение веса": 1,
        "Набор массы": 2,
        "Поддержание веса": 4,
      };

      // Сохраняем исходные значения, если пользователь не менял выбор:
      // в интерфейсе представлены не все уровни активности и цели.
      const activityLevel =
        originalActivity !== null && activity === activityLabels[originalActivity]
          ? originalActivity
          : activityMap[activity];
      const targetGoal =
        originalGoal !== null && goal === goalLabels[originalGoal]
          ? originalGoal
          : goalMap[goal];

      const payload = {
        gender: formData.gender === "Мужской" ? "m" : "f",
        age: age,
        weight: weight,
        height: height,
        activity_level: activityLevel,
        target_goal: targetGoal,
        target_steps: 0,
      };

      if (profile) {
        await updateHealthProfile(payload);
      } else {
        await createHealthProfile(payload);
      }

      navigate("/home");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const displayName = formData.name || user?.login || "друг";
  const displayEmail = user?.email || "";
  const previewCalories = profile
    ? round0((Number(profile.min_target_calories) + Number(profile.max_target_calories)) / 2)
    : 2000;
  const previewProteins = profile ? round0(profile.target_proteins) : 120;
  const previewFats = profile ? round0(profile.target_fats) : 65;
  const previewCarbs = profile ? round0(profile.target_carbs) : 235;
  const previewWater = profile ? round0(Number(profile.target_water) * 1000) : 2000;

  if (isDesktop) {
    return (
      <div className="flex min-h-screen items-start relative bg-[#f7fbf2]" data-m3-mode="green-LT">
        <div className="w-[640px] self-stretch p-16 bg-lightgreen-alightgreen inline-flex flex-col justify-start items-start gap-10">
          <div className="inline-flex items-center relative flex-[0_0_auto]">
            <img className="relative w-[130px] h-auto" alt="Tether" src={logotype} />
          </div>
          
          <div className="self-stretch text-lightgreen-adarkgreen text-3xl font-normal font-roboto leading-10">
            Ваш ритм. Ваши цели.
          </div>
          
          <div className="self-stretch text-lightgreen-adarkgreen text-lg font-normal font-inter leading-7">
            Расскажите немного о себе, чтобы настроить питание, воду и движение под ваши цели. Все данные можно изменить в профиле.
          </div>
        </div>

        <div className="flex-1 min-h-screen p-10 flex flex-col justify-center items-center">
          <div className="w-[820px] p-8 bg-[#f1f5ec] rounded-2xl flex flex-col justify-start items-start gap-6">
            <div className="flex flex-col gap-2 w-full">
              <h1 className="text-[#181d18] text-3xl font-normal font-roboto">
                Добро пожаловать, {displayName.split(' ')[0]}!
              </h1>
              <p className="text-gray-500 text-sm font-normal font-inter">
                Давайте настроим Tether под вас. Эти данные помогут определить ваши первые цели.
              </p>
              <p className="text-lightgreen-adarkgreen text-xs font-normal font-inter">
                {displayEmail ? `${displayEmail} · ` : ""}Настройка профиля
              </p>
            </div>

            <div className="w-full flex flex-col gap-4 mt-2">
              <h2 className="text-[#181d18] text-xl font-roboto">О вас</h2>
              
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Имя" name="name" value={formData.name} onChange={handleChange} />
                <InputField label="Дата рождения" name="birthDate" value={formData.birthDate} onChange={handleChange} />
                <InputField label="Пол" name="gender" value={formData.gender} onChange={handleChange} />
                <InputField label="Рост (см)" name="height" value={formData.height} onChange={handleChange} type="number" />
                <InputField label="Текущий вес (кг)" name="weight" value={formData.weight} onChange={handleChange} type="number" />
                <InputField label="Целевой вес (кг)" name="targetWeight" value={formData.targetWeight} onChange={handleChange} type="number" />
              </div>
            </div>

            <div className="w-full flex flex-col gap-3 mt-2">
              <h2 className="text-[#181d18] text-base font-medium font-roboto">Уровень активности</h2>
              <div className="flex gap-3 w-full">
                <SelectOption label="Умеренный" value="Умеренный" currentValue={activity} onChange={setActivity} />
                <SelectOption label="Низкий" value="Низкий" currentValue={activity} onChange={setActivity} />
                <SelectOption label="Высокий" value="Высокий" currentValue={activity} onChange={setActivity} />
              </div>
              <p className="text-gray-500 text-xs font-inter mt-1">
                {activity === "Умеренный" && "Умеренная активность — 3–5 тренировок в неделю."}
                {activity === "Низкий" && "Низкая активность — 1–2 тренировки в неделю."}
                {activity === "Высокий" && "Высокая активность — 6–7 тренировок в неделю."}
              </p>
            </div>

            <div className="w-full flex flex-col gap-3">
              <h2 className="text-[#181d18] text-base font-medium font-roboto">Ваша цель</h2>
              <div className="flex gap-3 w-full">
                <SelectOption label="Снижение веса" value="Снижение веса" currentValue={goal} onChange={setGoal} />
                <SelectOption label="Поддержание веса" value="Поддержание веса" currentValue={goal} onChange={setGoal} />
                <SelectOption label="Набор массы" value="Набор массы" currentValue={goal} onChange={setGoal} />
              </div>
            </div>

            <div className="w-full mt-2 p-4 bg-lightgreen-alightorange rounded-xl flex flex-col gap-3">
              <h2 className="text-[#181d18] text-xl font-roboto">Первые дневные ориентиры</h2>
              <div className="flex items-center justify-between w-full">
                <div className="text-lightgreen-adarkgreen text-2xl font-roboto">{previewCalories} ккал</div>
                <div className="flex flex-col gap-1 items-end">
                  <div className="flex gap-4 text-lightgreen-adarkgreen text-sm font-inter">
                    <span>Белки / Жиры / Углеводы</span>
                    <span>{previewProteins} / {previewFats} / {previewCarbs} г</span>
                  </div>
                  <div className="flex gap-4 text-lightgreen-adarkgreen text-sm font-inter">
                    <span>Вода</span>
                    <span>{previewWater} мл</span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-gray-500 text-xs font-inter w-full leading-5">
              Это стартовые ориентиры, а не медицинская рекомендация. Все данные и нормы можно изменить в профиле.
            </p>

            {error && <div className="text-red-500 text-sm font-inter">{error}</div>}

            <button
              onClick={handleSubmit}
              disabled={isLoading}
              className="w-full h-12 bg-lightgreen-adarkorange text-white rounded-full font-medium font-roboto hover:opacity-90 transition-opacity mt-2 disabled:opacity-50"
            >
              {isLoading ? "Сохранение..." : profile ? "Сохранить изменения" : "Завершить настройку"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#f7fbf2] flex flex-col">
      <div className="flex-1 px-5 pt-6 pb-8 overflow-y-auto">
        <div className="inline-flex items-center mb-6">
          <img className="w-[110px] h-auto" alt="Tether" src={logotype} />
        </div>

        <div className="flex flex-col gap-2 mb-5">
          <h1 className="text-[#181d18] text-3xl font-normal font-roboto leading-9">
            Добро пожаловать, {displayName.split(' ')[0]}!
          </h1>
          <p className="text-gray-500 text-sm font-normal font-inter leading-5">
            Давайте настроим Tether под вас. Эти данные помогут определить ваши первые цели.
          </p>
          <p className="text-lightgreen-adarkgreen text-xs font-normal font-inter">
            {displayEmail ? `${displayEmail} · ` : ""}Настройка профиля
          </p>
        </div>

        <div className="flex flex-col gap-4 mb-5">
          <h2 className="text-[#181d18] text-xl font-roboto leading-7">О вас</h2>
          <div className="flex flex-col gap-3.5">
            <InputField label="Имя" name="name" value={formData.name} onChange={handleChange} />
            <InputField label="Дата рождения" name="birthDate" value={formData.birthDate} onChange={handleChange} />
            <InputField label="Пол" name="gender" value={formData.gender} onChange={handleChange} />
            <InputField label="Рост (см)" name="height" value={formData.height} onChange={handleChange} type="number" />
            <InputField label="Текущий вес (кг)" name="weight" value={formData.weight} onChange={handleChange} type="number" />
            <InputField label="Целевой вес (кг)" name="targetWeight" value={formData.targetWeight} onChange={handleChange} type="number" />
          </div>
        </div>

        <div className="flex flex-col gap-2 mb-3">
          <h2 className="text-[#181d18] text-base font-medium font-roboto leading-6">Уровень активности</h2>
          <div className="flex flex-col gap-2">
            <SelectOption label="Умеренный" value="Умеренный" currentValue={activity} onChange={setActivity} />
            <SelectOption label="Низкий" value="Низкий" currentValue={activity} onChange={setActivity} />
            <SelectOption label="Высокий" value="Высокий" currentValue={activity} onChange={setActivity} />
          </div>
        </div>
        <p className="text-gray-500 text-xs font-inter leading-5 mb-5">
          {activity === "Умеренный" && "Умеренная активность — 3–5 тренировок в неделю."}
          {activity === "Низкий" && "Низкая активность — 1–2 тренировки в неделю."}
          {activity === "Высокий" && "Высокая активность — 6–7 тренировок в неделю."}
        </p>

        <div className="flex flex-col gap-2 mb-5">
          <h2 className="text-[#181d18] text-base font-medium font-roboto leading-6">Ваша цель</h2>
          <div className="flex flex-col gap-2">
            <SelectOption label="Снижение веса" value="Снижение веса" currentValue={goal} onChange={setGoal} />
            <SelectOption label="Поддержание веса" value="Поддержание веса" currentValue={goal} onChange={setGoal} />
            <SelectOption label="Набор массы" value="Набор массы" currentValue={goal} onChange={setGoal} />
          </div>
        </div>

        <div className="w-full p-4 bg-lightgreen-alightorange rounded-xl flex flex-col gap-3 mb-5">
          <h2 className="text-[#181d18] text-xl font-roboto leading-7">Первые дневные ориентиры</h2>
          <div className="flex flex-col gap-2.5">
            <div className="text-lightgreen-adarkgreen text-2xl font-roboto leading-8">{previewCalories} ккал</div>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Белки / Жиры / Углеводы</span>
                <span className="text-lightgreen-adarkgreen text-sm font-semibold font-inter">{previewProteins} / {previewFats} / {previewCarbs} г</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-lightgreen-adarkgreen text-sm font-normal font-inter">Вода</span>
                <span className="text-lightgreen-adarkgreen text-sm font-semibold font-inter">{previewWater} мл</span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-gray-500 text-xs font-inter leading-5 mb-6">
          Это стартовые ориентиры, а не медицинская рекомендация. Все данные и нормы можно изменить в профиле.
        </p>

        {error && <div className="text-red-500 text-sm font-inter mb-4">{error}</div>}

        <button
          onClick={handleSubmit}
          disabled={isLoading}
          className="w-full h-12 bg-lightgreen-adarkorange text-white rounded-full font-medium font-roboto hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {isLoading ? "Сохранение..." : profile ? "Сохранить изменения" : "Завершить настройку"}
        </button>
      </div>
      <div className="self-stretch h-6 flex justify-center items-center pb-2">
        <div className="w-36 h-[5px] bg-[#181d18] rounded-full" />
      </div>
    </div>
  );
};

export default OnboardingPage;