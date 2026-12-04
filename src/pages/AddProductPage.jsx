import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import {
  addEntry,
  addFavorite,
  getBaseProducts,
  getFavorites,
  removeFavorite,
} from "../api/diary";
import { getCurrentUser } from "../api/auth";
import { formatDayMonth, todayISO } from "../utils/date";
import Sidebar from "./Sidebar";
import categoryIcon from "../assets/Category-icon.svg";
import allIcon from "../assets/all.svg";

export default function AddProductPage() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [user, setUser] = useState(null);

  const [products, setProducts] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [portion, setPortion] = useState(100);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState("");
  const [addError, setAddError] = useState("");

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

  useEffect(() => {
    let cancelled = false;

    const fetchProducts = async () => {
      try {
        const [productData, favoriteData] = await Promise.all([
          getBaseProducts(),
          getFavorites().catch(() => []),
        ]);

        if (cancelled) {
          return;
        }

        setProducts(productData);
        setFavorites(favoriteData);
        if (productData.length > 0) {
          setSelectedProduct(productData[0]);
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

    fetchProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const favoritesByProduct = new Map(
    favorites
      .filter((favorite) => favorite.base_product_id != null)
      .map((favorite) => [favorite.base_product_id, favorite])
  );

  const favoriteProducts = products.filter((product) => favoritesByProduct.has(product.id));
  const sourceProducts = activeTab === "favorites" ? favoriteProducts : products;
  const filteredProducts = sourceProducts.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setAddError("");
  };

  const handleToggleFavorite = async (product) => {
    const favorite = favoritesByProduct.get(product.id);

    try {
      if (favorite) {
        await removeFavorite(favorite.id);
        setFavorites((current) => current.filter((item) => item.id !== favorite.id));
      } else {
        const created = await addFavorite({ base_product_id: product.id });
        setFavorites((current) => [...current, created]);
      }
    } catch (err) {
      setAddError(err.message);
    }
  };

  const handleAddToDiary = async () => {
    if (!selectedProduct) {
      setAddError("Выберите продукт из каталога");
      return;
    }

    const grams = Number(portion);
    if (!Number.isFinite(grams) || grams <= 0) {
      setAddError("Укажите вес порции больше 0 грамм");
      return;
    }

    setAddError("");
    setIsAdding(true);

    try {
      await addEntry(todayISO(), {
        base_product_id: selectedProduct.id,
        quantity_grams: grams,
      });
      navigate("/food-diary");
    } catch (err) {
      setAddError(err.message);
    } finally {
      setIsAdding(false);
    }
  };

  const calcValue = (valuePer100g) => {
    return ((valuePer100g * portion) / 100).toFixed(1);
  };

  const totalKcal = selectedProduct ? Math.round((selectedProduct.calories * portion) / 100) : 0;
  const totalProteins = selectedProduct ? calcValue(selectedProduct.proteins) : "0";
  const totalFats = selectedProduct ? calcValue(selectedProduct.fats) : "0";
  const totalCarbs = selectedProduct ? calcValue(selectedProduct.carbs) : "0";
  const today = todayISO();
  const avatarLetter = (user?.login || "П").charAt(0).toUpperCase();

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7fbf2]">Загрузка каталога...</div>;
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7fbf2] text-red-500">
        {error}
      </div>
    );
  }

  if (isDesktop) {
    return (
      <div className="flex min-h-screen items-start relative bg-[#f7fbf2]">
        <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />

        <div className="flex flex-col items-start relative flex-1 grow">
          <header className="flex h-20 items-center gap-3 pl-8 pr-10 border-b border-[#c1c9be] self-stretch w-full">
            <button
              onClick={() => navigate(-1)}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors"
              aria-label="Назад"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>

            <div className="flex-1 flex flex-col justify-center">
              <h1 className="font-m3-headline-large text-[#181d18] truncate">
                Добавить продукт
              </h1>
              <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">
                Дневник питания · Сегодня, {formatDayMonth(today)}
              </p>
            </div>
            <Link
              to="/profile"
              className="w-11 h-11 bg-lightgreen-alightgreen rounded-full flex items-center justify-center text-lightgreen-adarkgreen text-base font-medium focus-visible:ring-2 focus-visible:ring-lightgreen-adarkgreen focus-visible:ring-offset-2"
              aria-label="Профиль пользователя"
            >
              {avatarLetter}
            </Link>
          </header>

          <main className="flex flex-col items-start gap-6 p-10 self-stretch w-full">
            <div className="self-stretch inline-flex justify-start items-center gap-10 overflow-hidden">
              <div className="flex-1 h-14 max-w-[720px] bg-[#eef3e9] rounded-3xl flex justify-start items-center gap-1 overflow-hidden">
                <div className="flex-1 self-stretch p-1 flex justify-start items-center">
                  <button
                    type="button"
                    className="size-12 flex justify-center items-center rounded-full text-lightgreen-adarkgreen hover:bg-black/5"
                    aria-label="Поиск"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <line x1="3" y1="12" x2="21" y2="12" />
                      <line x1="3" y1="18" x2="21" y2="18" />
                    </svg>
                  </button>
                  <div className="flex-1 self-stretch px-5 flex justify-start items-center gap-2.5">
                    <input
                      type="text"
                      placeholder="Поиск продуктов..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-transparent outline-none text-[#4a5246] placeholder:text-[#4a5246] text-base font-['Inter'] tracking-wide"
                    />
                  </div>
                </div>
              </div>

              <div className="w-72 h-12 flex justify-center items-center">
                <button type="button" onClick={() => setActiveTab("all")} className="flex-1 h-12 py-1 flex justify-center items-center">
                  <span className={`flex-1 self-stretch rounded-l-[100px] outline outline-1 outline-offset-[-1px] inline-flex flex-col justify-center items-center overflow-hidden ${activeTab === "all" ? "bg-lightgreen-alightorange outline-lightgreen-adarkorange" : "outline-[#c1c9be]"}`}>
                    <span className="self-stretch flex-1 px-3 py-2.5 inline-flex justify-center items-center gap-2">
                      <img src={allIcon} alt="" className="w-4 h-4" aria-hidden="true" />
                      <span className="text-center text-lightgreen-adarkgreen text-sm font-medium font-['Inter'] leading-5 tracking-tight">
                        Все продукты
                      </span>
                    </span>
                  </span>
                </button>
                <button type="button" onClick={() => setActiveTab("favorites")} className="flex-1 h-12 py-1 flex justify-center items-center">
                  <span className={`flex-1 self-stretch rounded-r-[100px] outline outline-1 outline-offset-[-1px] inline-flex flex-col justify-center items-center gap-2.5 overflow-hidden ${activeTab === "favorites" ? "bg-lightgreen-alightorange outline-lightgreen-adarkorange" : "outline-[#c1c9be]"}`}>
                    <span className="self-stretch flex-1 px-3 py-2.5 inline-flex justify-center items-center gap-2">
                      <span className="text-center text-[#181d18] text-sm font-medium font-['Inter'] leading-5 tracking-tight">
                        Избранное
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            </div>

            <div className="self-stretch inline-flex justify-start items-start gap-8">
              <div className="flex-1 inline-flex flex-col justify-start items-start gap-4 overflow-hidden">
                <div className="self-stretch inline-flex justify-between items-start overflow-hidden">
                  <div className="flex-1 text-[#181d18] text-2xl font-normal font-['Inter'] leading-8">
                    Все продукты
                  </div>
                  <div className="text-lightgreen-adarkgreen text-xs font-normal font-['Inter']">
                    Показано {filteredProducts.length} из {sourceProducts.length}
                  </div>
                </div>

                <div className="self-stretch rounded-2xl outline outline-1 outline-offset-[-1px] outline-[#c1c9be] flex flex-col justify-start items-start overflow-hidden">
                  {filteredProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectProduct(p)}
                      className={`self-stretch pl-4 inline-flex justify-start items-center overflow-hidden text-left ${
                        selectedProduct?.id === p.id ? "bg-black/5" : ""
                      }`}
                    >
                      <span className="size-5 flex items-center justify-center shrink-0">
                        <img src={categoryIcon} alt="" className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="flex-1 min-h-12 rounded-sm inline-flex flex-col justify-center items-start overflow-hidden">
                        <span className="self-stretch px-4 py-2.5 rounded-xl inline-flex justify-start items-center gap-3">
                          <span className="flex-1 inline-flex flex-col justify-start items-start">
                            <span className="self-stretch flex flex-col justify-start items-start gap-[3px] overflow-hidden">
                              <span className="self-stretch text-[#181d18] text-base font-normal font-['Inter']">
                                {p.name}
                              </span>
                              <span className="self-stretch text-lightgreen-adarkgreen text-xs font-normal font-['Inter'] leading-4">
                                {p.calories} ккал / 100 г • б: {p.proteins} ж: {p.fats} у: {p.carbs}
                              </span>
                            </span>
                          </span>
                          <span className="min-h-7 inline-flex flex-col justify-center items-start gap-1">
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleToggleFavorite(p);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  handleToggleFavorite(p);
                                }
                              }}
                              className="text-right text-[#4a5246] text-sm font-medium font-['Inter'] leading-5 tracking-tight cursor-pointer"
                              aria-label={favoritesByProduct.has(p.id) ? "Убрать из избранного" : "Добавить в избранное"}
                            >
                              {favoritesByProduct.has(p.id) ? "★" : "☆"}
                            </span>
                          </span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-96 pt-12 inline-flex flex-col justify-start items-start gap-4">
                <div className="self-stretch relative rounded-2xl inline-flex justify-start items-start">
                  <div className="w-full h-full inset-0 absolute bg-lightgreen-alightgreen rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch text-[#181d18] text-2xl font-normal font-['Inter'] leading-8">
                        Выбранный продукт
                      </div>
                      <div className="self-stretch text-lightgreen-adarkgreen text-sm font-normal font-['Inter'] leading-5">
                        {selectedProduct ? selectedProduct.name : "Не выбран"}
                      </div>
                      <label className="self-stretch h-14 rounded-sm flex flex-col justify-start items-start">
                        <span className="self-stretch flex-1 rounded-sm outline outline-1 outline-offset-[-1px] outline-[#c1c9be] flex flex-col justify-start items-start gap-2.5 relative">
                          <span className="self-stretch flex-1 pl-4 py-1 rounded-tl-sm rounded-tr-sm inline-flex justify-start items-start gap-1">
                            <span className="flex-1 h-12 py-1 relative inline-flex flex-col justify-center items-start">
                              <input
                                type="number"
                                min={1}
                                value={portion}
                                onChange={(e) => setPortion(Number(e.target.value) || 0)}
                                className="w-full bg-transparent outline-none text-[#181d18] text-base font-['Inter'] leading-6 tracking-wide"
                              />
                              <span className="px-1 left-[-4px] top-[-12px] absolute bg-lightgreen-alightgreen text-[#4a5246] text-xs font-normal font-['Inter'] leading-4 tracking-wide">
                                Порция (г)
                              </span>
                            </span>
                          </span>
                        </span>
                      </label>
                      <div className="self-stretch text-lightgreen-adarkgreen text-xs font-normal font-['Inter'] leading-4">
                        Итого
                      </div>
                      <div className="text-lightgreen-adarkgreen text-xl font-normal font-['Inter']">
                        {totalKcal} ккал
                      </div>
                      <button
                        type="button"
                        onClick={handleAddToDiary}
                        disabled={isAdding || !selectedProduct}
                        className="self-stretch h-12 inline-flex justify-center items-center disabled:opacity-50"
                      >
                        <span className="flex-1 bg-lightgreen-adarkgreen rounded-[100px] inline-flex flex-col justify-center items-center overflow-hidden hover:opacity-90">
                          <span className="self-stretch px-4 py-2.5 inline-flex justify-center items-center gap-2">
                            <span className="text-white text-sm font-medium font-['Inter'] leading-5 tracking-tight">
                              {isAdding ? "Добавление..." : "Добавить в Дневник"}
                            </span>
                          </span>
                        </span>
                      </button>

                      {addError && (
                        <div className="self-stretch text-red-500 text-xs font-inter leading-4">
                          {addError}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="self-stretch relative rounded-2xl inline-flex justify-start items-start">
                  <div className="w-96 h-44 left-0 top-0 absolute bg-lightgreen-alightorange rounded-xl overflow-hidden" />
                  <div className="flex-1 rounded-xl flex justify-start items-start overflow-hidden relative">
                    <div className="flex-1 p-6 inline-flex flex-col justify-start items-start gap-4">
                      <div className="self-stretch text-[#181d18] text-2xl font-normal font-['Inter'] leading-8">
                        Пищевая ценность
                      </div>
                      <div className="self-stretch inline-flex justify-between items-center">
                        <span className="text-lightgreen-adarkgreen text-sm font-normal font-['Inter']">Белки</span>
                        <span className="text-lightgreen-adarkgreen text-sm font-normal font-['Inter']">{totalProteins} г</span>
                      </div>
                      <div className="self-stretch inline-flex justify-between items-center">
                        <span className="text-lightgreen-adarkgreen text-sm font-normal font-['Inter']">Жиры</span>
                        <span className="text-lightgreen-adarkgreen text-sm font-normal font-['Inter']">{totalFats} г</span>
                      </div>
                      <div className="self-stretch inline-flex justify-between items-center">
                        <span className="text-lightgreen-adarkgreen text-sm font-normal font-['Inter']">Углеводы</span>
                        <span className="text-lightgreen-adarkgreen text-sm font-normal font-['Inter']">{totalCarbs} г</span>
                      </div>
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
      <div className="flex-1 px-5 pt-4 pb-2 overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors"
            aria-label="Назад"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <div className="text-[#181d18] text-xl font-normal font-roboto leading-7">Добавить продукт</div>
          <div className="w-10" />
        </div>

        <div className="w-full h-14 bg-[#eef3e9] rounded-3xl flex justify-start items-center gap-1 overflow-hidden mb-4">
          <div className="flex-1 self-stretch p-1 flex justify-start items-center">
            <button type="button" className="w-12 h-12 flex justify-center items-center rounded-full text-lightgreen-adarkgreen">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="flex-1 self-stretch px-5 flex justify-start items-center gap-2.5">
              <input
                type="text"
                placeholder="Поиск продуктов..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent outline-none text-[#4a5246] placeholder:text-[#4a5246] text-base font-['Inter'] tracking-wide"
              />
            </div>
          </div>
        </div>

        <div className="w-full h-11 flex justify-center items-center mb-4">
          <button type="button" onClick={() => setActiveTab("all")} className="flex-1 h-11 py-1 flex justify-center items-center">
            <span className={`flex-1 self-stretch rounded-l-[100px] outline outline-1 outline-offset-[-1px] inline-flex flex-col justify-center items-center overflow-hidden ${activeTab === "all" ? "bg-lightgreen-alightorange outline-lightgreen-adarkorange" : "outline-[#c1c9be]"}`}>
              <span className="self-stretch flex-1 px-3 py-2.5 inline-flex justify-center items-center gap-2">
                <img src={allIcon} alt="" className="w-4 h-4" aria-hidden="true" />
                <span className="text-center text-lightgreen-adarkgreen text-sm font-medium font-['Inter'] leading-5 tracking-tight">
                  Все продукты
                </span>
              </span>
            </span>
          </button>
          <button type="button" onClick={() => setActiveTab("favorites")} className="flex-1 h-11 py-1 flex justify-center items-center">
            <span className={`flex-1 self-stretch rounded-r-[100px] outline outline-1 outline-offset-[-1px] inline-flex flex-col justify-center items-center gap-2.5 overflow-hidden ${activeTab === "favorites" ? "bg-lightgreen-alightorange outline-lightgreen-adarkorange" : "outline-[#c1c9be]"}`}>
              <span className="self-stretch flex-1 px-3 py-2.5 inline-flex justify-center items-center gap-2">
                <span className="text-center text-[#181d18] text-sm font-medium font-['Inter'] leading-5 tracking-tight">
                  Избранное
                </span>
              </span>
            </span>
          </button>
        </div>

        <div className="w-full rounded-2xl border border-[#c1c9be] flex flex-col overflow-hidden mb-4">
          {filteredProducts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectProduct(p)}
              className={`w-full pl-4 flex items-center text-left border-b border-[#c1c9be]/30 last:border-0 ${
                selectedProduct?.id === p.id ? "bg-black/5" : ""
              }`}
            >
              <span className="w-5 h-5 flex items-center justify-center shrink-0">
                <img src={categoryIcon} alt="" className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="flex-1 min-h-[52px] flex flex-col justify-center overflow-hidden">
                <span className="w-full px-4 py-2.5 flex items-center gap-3">
                  <span className="flex-1 flex flex-col gap-[3px]">
                    <span className="text-[#181d18] text-base font-semibold font-inter">{p.name}</span>
                    <span className="text-lightgreen-adarkgreen text-xs font-normal font-inter leading-4">
                      {p.calories} ккал / 100 г
                    </span>
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation();
                      handleToggleFavorite(p);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        event.stopPropagation();
                        handleToggleFavorite(p);
                      }
                    }}
                    className="text-[#4a5246] text-sm font-medium font-inter cursor-pointer"
                    aria-label={favoritesByProduct.has(p.id) ? "Убрать из избранного" : "Добавить в избранное"}
                  >
                    {favoritesByProduct.has(p.id) ? "★" : "☆"}
                  </span>
                </span>
              </span>
            </button>
          ))}
        </div>

        <div className="w-full p-4 bg-lightgreen-alightgreen rounded-2xl flex flex-col gap-4 mt-6">
          <div className="flex flex-col gap-1">
            <span className="text-[#181d18] text-2xl font-normal font-roboto leading-8">Выбранный продукт</span>
            <span className="text-lightgreen-adarkgreen text-sm font-semibold font-inter line-clamp-1">
              {selectedProduct ? selectedProduct.name : "Не выбран"}
            </span>
          </div>
          
          <label className="w-full h-14 rounded-sm flex flex-col justify-start relative">
            <span className="w-full flex-1 rounded-sm outline outline-1 outline-offset-[-1px] outline-[#c1c9be] flex flex-col justify-start relative">
              <span className="w-full flex-1 pl-4 py-1 rounded-tl-sm rounded-tr-sm flex justify-start">
                <span className="flex-1 h-12 py-1 relative flex flex-col justify-center">
                  <input
                    type="number"
                    min={1}
                    value={portion}
                    onChange={(e) => setPortion(Number(e.target.value) || 0)}
                    className="w-full bg-transparent outline-none text-[#181d18] text-base font-inter leading-6 tracking-wide"
                  />
                  <span className="px-1 left-[-4px] top-[-12px] absolute bg-lightgreen-alightgreen text-[#4a5246] text-xs font-normal font-inter leading-4 tracking-wide">
                    Порция (г)
                  </span>
                </span>
              </span>
            </span>
          </label>
          
          <div className="flex gap-3.5 items-end">
             <div className="flex-1 flex flex-col gap-[3px]">
                <span className="text-lightgreen-adarkgreen text-xs font-normal font-inter">Итого</span>
                <span className="text-lightgreen-adarkgreen text-xl font-bold font-inter">{totalKcal} ккал</span>
             </div>
          </div>

          <button
            type="button"
            onClick={handleAddToDiary}
            disabled={isAdding || !selectedProduct}
            className="w-full h-12 bg-lightgreen-adarkgreen rounded-[100px] flex justify-center items-center text-white text-sm font-medium font-roboto disabled:opacity-50"
          >
            {isAdding ? "Добавление..." : "Добавить в Дневник"}
          </button>

          {addError && (
            <span className="text-red-500 text-xs font-inter leading-4">{addError}</span>
          )}
        </div>
      </div>
    </div>
  );
}