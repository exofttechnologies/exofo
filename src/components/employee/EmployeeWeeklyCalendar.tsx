import React, { useMemo } from 'react';

interface EmployeeWeeklyCalendarProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (isoDate: string) => void;
  highlightedDates?: Set<string>;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const EmployeeWeeklyCalendar: React.FC<EmployeeWeeklyCalendarProps> = ({
  selectedDate,
  onSelectDate,
  highlightedDates,
}) => {
  const days = useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon, ...
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diffToMonday);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        iso: toIsoDate(d),
        dayNum: d.getDate(),
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      };
    });
  }, []);

  return (
    <section
      aria-label="Weekly Calendar"
      className="w-full py-2 mb-6 select-none"
    >
      <div className="grid grid-cols-7 gap-1 sm:gap-2 items-center max-w-lg mx-auto lg:max-w-none">
        {days.map((day) => {
          const isSelected = day.iso === selectedDate;
          const hasEvent = highlightedDates?.has(day.iso);

          return (
            <button
              key={day.iso}
              type="button"
              onClick={() => onSelectDate(day.iso)}
              aria-pressed={isSelected}
              aria-label={`${day.weekday} ${day.dayNum}`}
              className={`relative mx-auto w-full max-w-[56px] flex flex-col items-center justify-center transition-all duration-200 active:scale-95 ${
                isSelected
                  ? 'rounded-full bg-[#2C2C2E] text-white py-3.5 sm:py-4 shadow-[0_8px_20px_rgba(15,23,42,0.18)]'
                  : 'rounded-full text-[#9CA3AF] hover:text-slate-700 hover:bg-black/[0.04] py-3 sm:py-3.5'
              }`}
            >
              <span
                className={`text-[13px] sm:text-sm font-semibold leading-none tabular-nums ${
                  isSelected ? 'text-white' : 'text-[#9CA3AF]'
                }`}
              >
                {day.dayNum}
              </span>
              <span
                className={`text-[11px] sm:text-xs font-medium mt-1.5 leading-none ${
                  isSelected ? 'text-white/95' : 'text-[#A1A8B3]'
                }`}
              >
                {day.weekday}
              </span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-2 transition-opacity ${
                  isSelected
                    ? 'bg-white opacity-100'
                    : hasEvent
                    ? 'bg-slate-400 opacity-80'
                    : 'bg-transparent opacity-0'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
