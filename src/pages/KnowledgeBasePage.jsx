import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMediaQuery } from "./useMediaQuery";
import { getKbArticles, getKbBlocks } from "../api/kb";
import { getCurrentUser } from "../api/auth";
import Sidebar from "./Sidebar";
import bottomIcon from "../assets/mobile_bottom.svg";

const PAGE_SIZE = 10;

const CATEGORIES = [
  { value: "", label: "Все вопросы" },
  { value: "general", label: "Общие вопросы" },
  { value: "calories", label: "Калории" },
  { value: "nutrients", label: "Нутриенты" },
  { value: "methods", label: "Методы расчёта" },
  { value: "standards", label: "Стандарты" },
  { value: "hydration", label: "Вода" },
];

const CATEGORY_LABELS = {
  general: "Общие вопросы",
  calories: "Калории",
  nutrients: "Нутриенты",
  methods: "Методы расчёта",
  standards: "Стандарты",
  hydration: "Вода",
};

const getCategoryLabel = (value) => CATEGORY_LABELS[value] || value;

const ArticleCard = ({ article, number, isOpen, onToggle }) => {
  const tags = String(article.tags || "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);

  return (
    <article className="self-stretch bg-white rounded-2xl border border-[#c1c9be] overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-5 py-4 flex items-start gap-4 text-left transition-colors hover:bg-black/[0.02]"
      >
        <span className="mt-0.5 w-8 h-8 shrink-0 rounded-full bg-lightgreen-alightgreen flex items-center justify-center text-lightgreen-adarkgreen text-sm font-semibold font-inter">
          {number}
        </span>
        <span className="flex-1 flex flex-col gap-2">
          <span className="text-[#181d18] text-base font-medium font-inter leading-6">
            {article.question}
          </span>
          <span className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-lightgreen-alightgreen text-lightgreen-adarkgreen text-[11px] font-inter">
              {getCategoryLabel(article.category)}
            </span>
            {article.block && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#f1f5ec] text-gray-500 text-[11px] font-inter">
                {article.block}
              </span>
            )}
          </span>
        </span>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`shrink-0 mt-1 text-lightgreen-adarkgreen transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {isOpen && (
        <div className="px-5 pb-5">
          <div className="pl-12">
            <p className="text-sm text-[#424940] font-inter leading-6 whitespace-pre-line">
              {article.answer}
            </p>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-[#f1f5ec] text-gray-500 text-[11px] font-inter"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
};

export const KnowledgeBasePage = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [user, setUser] = useState(null);
  const [articles, setArticles] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [meta, setMeta] = useState({
    total: 0,
    page: 1,
    total_pages: 1,
    has_next: false,
    has_prev: false,
  });
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [block, setBlock] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;

    const fetchArticles = async () => {
      setIsLoading(true);
      setError("");

      try {
        const data = await getKbArticles({
          page,
          pageSize: PAGE_SIZE,
          category,
          block,
          q: query,
        });

        if (cancelled) {
          return;
        }

        setArticles(data?.items || []);
        setMeta({
          total: data?.total || 0,
          page: data?.page || 1,
          total_pages: data?.total_pages || 1,
          has_next: Boolean(data?.has_next),
          has_prev: Boolean(data?.has_prev),
        });
        if (!query && !category && !block) {
          setTotalCount(data?.total || 0);
        }
        setOpenId(null);
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setArticles([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    fetchArticles();

    return () => {
      cancelled = true;
    };
  }, [page, category, block, query, reloadKey]);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      getKbBlocks().catch(() => []),
      getCurrentUser().catch(() => null),
    ]).then(([blockList, userData]) => {
      if (!cancelled) {
        setBlocks(blockList || []);
        setUser(userData);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const avatarLetter = (user?.login || "Б").charAt(0).toUpperCase();

  const selectCategory = (value) => {
    setCategory(value);
    setPage(1);
  };

  const selectBlock = (value) => {
    setBlock(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearchInput("");
    setQuery("");
    setCategory("");
    setBlock("");
    setPage(1);
  };

  const changePage = (nextPage) => {
    setPage(nextPage);
    setOpenId(null);
  };

  const renderList = () => {
    if (isLoading) {
      return (
        <div className="self-stretch p-8 text-center text-sm text-gray-500 font-inter bg-white rounded-2xl border border-[#c1c9be]">
          Загрузка вопросов...
        </div>
      );
    }

    if (error) {
      return (
        <div className="self-stretch p-8 rounded-2xl border border-[#c1c9be] bg-white flex flex-col items-center gap-3">
          <p className="text-red-500 text-sm font-inter text-center">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="h-10 px-4 rounded-[100px] bg-lightgreen-adarkgreen text-white text-sm font-medium font-inter"
          >
            Повторить
          </button>
        </div>
      );
    }

    if (articles.length === 0) {
      return (
        <div className="self-stretch p-8 rounded-2xl border border-[#c1c9be] bg-white flex flex-col items-center gap-3">
          <p className="text-gray-500 text-sm font-inter text-center">
            По вашему запросу ничего не найдено.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="h-10 px-4 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-inter"
          >
            Сбросить фильтры
          </button>
        </div>
      );
    }

    const offset = (meta.page - 1) * PAGE_SIZE;

    return (
      <div className="self-stretch flex flex-col gap-3">
        {articles.map((article, index) => (
          <ArticleCard
            key={article.id}
            article={article}
            number={offset + index + 1}
            isOpen={openId === article.id}
            onToggle={() => setOpenId((current) => (current === article.id ? null : article.id))}
          />
        ))}
      </div>
    );
  };

  const renderPagination = () =>
    meta.total > PAGE_SIZE ? (
      <div className="self-stretch flex items-center justify-between gap-3 mt-2">
        <button
          type="button"
          onClick={() => changePage(meta.page - 1)}
          disabled={!meta.has_prev || isLoading}
          className="h-10 px-4 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-inter disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Назад
        </button>
        <span className="text-gray-500 text-xs font-inter">
          Страница {meta.page} из {Math.max(meta.total_pages, 1)}
        </span>
        <button
          type="button"
          onClick={() => changePage(meta.page + 1)}
          disabled={!meta.has_next || isLoading}
          className="h-10 px-4 rounded-[100px] border border-[#c1c9be] text-[#181d18] text-sm font-medium font-inter disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Вперёд
        </button>
      </div>
    ) : null;

  const renderCategoryChips = () => (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {CATEGORIES.map((item) => (
        <button
          key={item.value || "all"}
          type="button"
          onClick={() => selectCategory(item.value)}
          className={`h-9 px-4 rounded-[100px] shrink-0 text-sm font-inter border transition-colors ${
            category === item.value
              ? "bg-lightgreen-adarkorange border-lightgreen-adarkorange text-white"
              : "bg-[#f1f5ec] border-[#c1c9be] text-lightgreen-adarkgreen hover:bg-lightgreen-alightgreen"
          }`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  const renderBlockChips = (mobile = false) => (
    <div className={mobile ? "flex gap-2 overflow-x-auto pb-1" : "flex flex-col gap-1"}>
      <button
        type="button"
        onClick={() => selectBlock("")}
        className={`${mobile ? "h-8 px-3 shrink-0 rounded-[100px] border text-xs" : "w-full text-left px-3 py-2 rounded-lg text-sm"} font-inter transition-colors ${
          block === ""
            ? "bg-lightgreen-alightorange border-lightgreen-alightorange text-[#181d18] font-medium"
            : mobile
              ? "bg-[#f1f5ec] border-[#c1c9be] text-lightgreen-adarkgreen"
              : "text-lightgreen-adarkgreen hover:bg-black/5"
        }`}
      >
        Все темы
      </button>
      {blocks.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => selectBlock(item)}
          className={`${mobile ? "h-8 px-3 shrink-0 rounded-[100px] border text-xs" : "w-full text-left px-3 py-2 rounded-lg text-sm"} font-inter transition-colors ${
            block === item
              ? "bg-lightgreen-alightorange border-lightgreen-alightorange text-[#181d18] font-medium"
              : mobile
                ? "bg-[#f1f5ec] border-[#c1c9be] text-lightgreen-adarkgreen"
                : "text-lightgreen-adarkgreen hover:bg-black/5"
          }`}
        >
          {item}
        </button>
      ))}
    </div>
  );

  const searchBar = (
    <div className="w-full h-14 bg-[#eef3e9] rounded-3xl flex items-center gap-2 px-4">
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="text-lightgreen-adarkgreen shrink-0"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <line x1="16.5" y1="16.5" x2="21" y2="21" />
      </svg>
      <input
        type="text"
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        placeholder="Поиск по вопросам и ответам..."
        aria-label="Поиск по базе знаний"
        className="flex-1 min-w-0 bg-transparent outline-none text-[#4a5246] placeholder:text-[#4a5246] text-base font-inter"
      />
      {searchInput && (
        <button
          type="button"
          onClick={() => setSearchInput("")}
          aria-label="Очистить поиск"
          className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-lightgreen-adarkgreen hover:bg-black/5"
        >
          ×
        </button>
      )}
    </div>
  );

  if (isDesktop) {
    return (
      <div className="flex min-h-screen items-start relative bg-[#f7fbf2]" data-m3-mode="green-LT" data-shape-mode="baseline">
        <Sidebar isOpen={isSidebarOpen} onToggle={() => setIsSidebarOpen(!isSidebarOpen)} />

        <div className="flex flex-col items-start relative flex-1 grow">
          <header className="flex h-[88px] items-center gap-3 pl-8 pr-10 py-0 relative self-stretch w-full border-b border-[#c1c9be]">
            <div className="flex-1 flex flex-col items-start justify-center">
              <h1 className="font-m3-headline-large text-[#181d18] truncate">База знаний</h1>
              <p className="font-inter font-medium text-lightgreen-adarkgreen text-sm tracking-[0.50px] leading-4">
                Вопросы и ответы о питании, калориях и нормах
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

          <main className="flex-col items-start gap-5 p-10 self-stretch w-full flex relative">
            {searchBar}
            {renderCategoryChips()}

            <div className="self-stretch inline-flex justify-start items-start gap-8">
              <section className="flex-1 inline-flex flex-col justify-start items-start gap-4">
                <div className="self-stretch inline-flex justify-between items-center">
                  <h2 className="text-[#181d18] text-2xl font-normal font-roboto leading-8">
                    Вопросы и ответы
                  </h2>
                  <span className="text-lightgreen-adarkgreen text-xs font-normal font-inter">
                    Найдено: {isLoading ? "…" : meta.total}
                  </span>
                </div>

                {renderList()}
                {renderPagination()}
              </section>

              <aside className="w-96 inline-flex flex-col justify-start items-start gap-4">
                <div className="self-stretch p-6 bg-[#f1f5ec] rounded-2xl flex flex-col gap-3">
                  <h2 className="text-[#181d18] text-xl font-normal font-roboto">Темы</h2>
                  {renderBlockChips(false)}
                </div>

                <div className="self-stretch p-6 bg-lightgreen-alightgreen rounded-2xl flex flex-col gap-2">
                  <h2 className="text-[#181d18] text-xl font-normal font-roboto">О базе знаний</h2>
                  <p className="text-lightgreen-adarkgreen text-sm font-normal font-inter leading-5">
                    Ответы на частые вопросы о калорийности, БЖУ, методах расчёта и стандартах маркировки.
                  </p>
                  <p className="text-lightgreen-adarkgreen text-sm font-semibold font-inter">
                    {totalCount} вопросов · {blocks.length} тем
                  </p>
                </div>

                <div className="self-stretch p-6 bg-lightgreen-alightorange rounded-2xl flex flex-col gap-3">
                  <h2 className="text-[#181d18] text-xl font-normal font-roboto">Не нашли ответ?</h2>
                  <p className="text-[#181d18] text-sm font-normal font-inter leading-5">
                    Откройте дневник питания — нормы и расчёты уже подставлены под ваш профиль.
                  </p>
                  <Link
                    to="/food-diary"
                    className="self-start h-10 px-4 rounded-[100px] bg-lightgreen-adarkgreen text-white text-sm font-medium font-inter flex items-center"
                  >
                    Открыть дневник
                  </Link>
                </div>
              </aside>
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
          <Link
            to="/home"
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5"
            aria-label="На главную"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </Link>
          <div className="text-[#181d18] text-xl font-normal font-roboto leading-7">База знаний</div>
          <div className="w-10" />
        </div>

        {searchBar}

        <div className="mt-4 -mx-5 px-5">
          {renderCategoryChips()}
        </div>

        <div className="mt-4">
          <div className="text-[#181d18] text-sm font-semibold font-inter mb-2">Темы</div>
          <div className="-mx-5 px-5">{renderBlockChips(true)}</div>
        </div>

        <div className="flex items-center justify-between mt-5 mb-3">
          <h2 className="text-[#181d18] text-2xl font-normal font-roboto leading-8">Вопросы и ответы</h2>
          <span className="text-lightgreen-adarkgreen text-xs font-normal font-inter">
            {isLoading ? "…" : meta.total}
          </span>
        </div>

        {renderList()}
        {renderPagination()}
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
            <div className="w-14 h-8 bg-lightgreen-alightgreen rounded-2xl flex justify-center items-center">
              <img src={bottomIcon} alt="" className="w-6 h-6" />
            </div>
            <span className="text-lightgreen-adarkgreen text-xs font-medium font-roboto">База</span>
          </Link>
        </div>
        <div className="self-stretch h-5 flex justify-center items-center">
          <div className="w-36 h-[5px] bg-[#181d18] rounded-full" />
        </div>
      </div>
    </div>
  );
};

export default KnowledgeBasePage;
