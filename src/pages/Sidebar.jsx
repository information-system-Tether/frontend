import { NavLink } from 'react-router-dom';
import categoryIcon from '../assets/Category-icon.svg';
import powerIcon from '../assets/power.svg';
import waterIcon from '../assets/metric-icon.svg';
import scalesIcon from '../assets/scales.svg';

const iconClass = 'w-5 h-5';

const HomeIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#34461F"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
  </svg>
);

const BookIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#34461F"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 0 4 22.5V4.5Z" />
    <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20" />
  </svg>
);

const UserIcon = ({ className }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="#34461F"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
  </svg>
);

const menuItems = [
  { to: '/home', label: 'Главная', icon: <HomeIcon className={iconClass} /> },
  {
    to: '/food-diary',
    label: 'Дневник питания',
    icon: <img src={categoryIcon} alt="" className={iconClass} />,
  },
  {
    to: '/workouts',
    label: 'Тренировки',
    icon: <img src={powerIcon} alt="" className={iconClass} />,
  },
  {
    to: '/water',
    label: 'Вода',
    icon: <img src={waterIcon} alt="" className={iconClass} />,
  },
  {
    to: '/weight',
    label: 'Вес',
    icon: <img src={scalesIcon} alt="" className={iconClass} />,
  },
  {
    to: '/knowledge',
    label: 'База знаний',
    icon: <BookIcon className={iconClass} />,
  },
  {
    to: '/profile',
    label: 'Профиль',
    icon: <UserIcon className={iconClass} />,
  },
];

export default function Sidebar({ isOpen, onToggle }) {
  return (
    <div
      className={`self-stretch bg-lightgreen-alightgreen inline-flex flex-col justify-start items-start overflow-hidden transition-all duration-300 ease-in-out shrink-0 ${
        isOpen ? 'w-56 px-5' : 'w-16 px-2'
      }`}
    >
      <div className="self-stretch h-28 relative flex items-center">
        <button
          type="button"
          onClick={onToggle}
          aria-label={isOpen ? 'Скрыть меню' : 'Показать меню'}
          className="w-12 h-12 flex justify-center items-center rounded-2xl text-lightgreen-adarkgreen hover:bg-black/5 transition-colors"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </div>

      <div className="self-stretch flex flex-col justify-start items-start gap-3 mt-4">
        <nav className="self-stretch flex flex-col justify-start items-start overflow-hidden w-full">
          {menuItems.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              title={!isOpen ? label : undefined}
              aria-label={label}
              className={({ isActive }) =>
                `self-stretch h-10 inline-flex items-center overflow-hidden text-lightgreen-adarkgreen text-sm hover:bg-black/5 rounded-lg transition-all duration-300 ${
                  isActive ? 'font-medium bg-black/5' : 'font-normal'
                } ${isOpen ? 'justify-start px-3 gap-3' : 'justify-center px-0'}`
              }
            >
              <span className="w-5 h-5 shrink-0 flex items-center justify-center">
                {icon}
              </span>
              {isOpen && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
