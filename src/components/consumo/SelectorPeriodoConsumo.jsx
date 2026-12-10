import { ChevronUp, ChevronDown, Calendar, CalendarDays, CalendarRange } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const PERIOD_OPTIONS = [
  {
    id: 'day',
    labelKey: 'consumption.day',
    Icon: Calendar,
  },
  {
    id: 'week',
    labelKey: 'consumption.week',
    Icon: CalendarDays,
  },
  {
    id: 'month',
    labelKey: 'consumption.month',
    Icon: CalendarRange,
  },
];

export const SelectorPeriodoConsumo = ({
  selectedPeriod,
  onSelectPeriod,
  isCalendarOpen,
  onToggleCalendar,
}) => {
  const { t } = useLanguage();

  return (
    <div className="w-full">
      <div className="flex items-center bg-white dark:bg-[#0E1A29] rounded-[28px] p-1.5 sm:p-2 shadow-md border border-slate-200/80 dark:border-slate-800 divide-x divide-slate-200/70 dark:divide-slate-800">
        {PERIOD_OPTIONS.map((opt) => {
          const isActive = selectedPeriod === opt.id;
          const label = t(opt.labelKey);
          const PeriodIcon = opt.Icon;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                if (isActive) {
                  onToggleCalendar();
                } else {
                  onSelectPeriod(opt.id);
                }
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3.5 transition-all cursor-pointer select-none first:rounded-l-[22px] last:rounded-r-[22px] min-w-0 ${
                isActive
                  ? 'bg-cyan-50/90 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
              aria-pressed={isActive}
            >
              <span
                className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                  isActive
                    ? 'bg-gradient-to-br from-cyan-400 to-blue-600 text-white shadow-sm shadow-cyan-500/30 scale-105'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400'
                }`}
              >
                <PeriodIcon className="w-4 h-4" strokeWidth={2.2} />
              </span>
              <span className="font-black text-[11px] sm:text-xs tracking-wide uppercase truncate">
                {label}
              </span>
              {isActive && (
                <span className="text-cyan-600 dark:text-cyan-400 ml-0.5 shrink-0">
                  {isCalendarOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SelectorPeriodoConsumo;
