
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  placeholder?: string;
  className?: string;
}

type CalendarView = 'days' | 'months' | 'years';

const monthNames = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril',
  'Maio', 'Junho', 'Julho', 'Agosto',
  'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const weekDays = ['seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.', 'dom.'];

const toISO = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseISO = (value: string) => {
  if (!value) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
};

const formatBR = (value: string) => {
  const date = parseISO(value);
  return date ? date.toLocaleDateString('pt-BR') : '';
};

const startOfMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  min,
  max,
  disabled = false,
  required = false,
  id,
  placeholder = 'Selecionar data',
  className = '',
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(parseISO(value) || new Date()),
  );
  const [view, setView] = useState<CalendarView>('days');
  const [decadeStart, setDecadeStart] = useState(() => {
    const year = (parseISO(value) || new Date()).getFullYear();
    return Math.floor(year / 10) * 10;
  });
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [direction, setDirection] = useState(1);

  const selectedDate = parseISO(value);
  const today = new Date();
  const minDate = parseISO(min || '');
  const maxDate = parseISO(max || '');

  const isDisabled = (date: Date) =>
    (!!minDate && date < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate())) ||
    (!!maxDate && date > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()));

  const updateMonth = (amount: number) => {
    setDirection(amount >= 0 ? 1 : -1);
    setVisibleMonth(current =>
      new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );
  };

  const updateYear = (amount: number) => {
    setDirection(amount >= 0 ? 1 : -1);
    setVisibleMonth(current =>
      new Date(current.getFullYear() + amount, current.getMonth(), 1),
    );
  };

  const openCalendar = () => {
    if (disabled) return;

    const date = parseISO(value) || new Date();

    setVisibleMonth(startOfMonth(date));
    setDecadeStart(Math.floor(date.getFullYear() / 10) * 10);
    setView('days');
    setOpen(true);
  };

  const closeCalendar = () => setOpen(false);

  const selectDate = (date: Date) => {
    if (isDisabled(date)) return;
    onChange(toISO(date));
    closeCalendar();
  };

  const selectMonth = (month: number) => {
    setVisibleMonth(new Date(visibleMonth.getFullYear(), month, 1));
    setView('days');
  };

  const selectYear = (year: number) => {
    setVisibleMonth(new Date(year, visibleMonth.getMonth(), 1));
    setDecadeStart(Math.floor(year / 10) * 10);
    setView('months');
  };

  useEffect(() => {
    if (!open) return;

    const handlePointer = (event: PointerEvent) => {
      const target = event.target as Node;

      if (
        !rootRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        closeCalendar();
      }
    };

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCalendar();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not(:disabled):not([tabindex="-1"])',
        ),
      );

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);

    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !panelRef.current) return;

    const preferredDate = selectedDate && !isDisabled(selectedDate)
      ? selectedDate
      : !isDisabled(today)
        ? today
        : null;

    const preferredButton = preferredDate
      ? panelRef.current.querySelector<HTMLButtonElement>(
          `[data-date="${toISO(preferredDate)}"]`,
        )
      : null;

    const firstButton = panelRef.current.querySelector<HTMLButtonElement>(
      'button:not(:disabled)',
    );

    (preferredButton ?? firstButton)?.focus();
  }, [open, view, visibleMonth, decadeStart]);

  useEffect(() => {
    if (open) return;

    if (triggerRef.current && document.activeElement !== triggerRef.current) {
      triggerRef.current.focus();
    }
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;

    const updatePosition = () => {
      const rect = rootRef.current?.getBoundingClientRect();
      if (!rect) return;

      const panelHeight = panelRef.current?.offsetHeight || 380;
      const panelWidth = Math.min(320, window.innerWidth - 24);
      const spaceBelow = window.innerHeight - rect.bottom;
      const placeBelow = spaceBelow >= panelHeight + 12 || spaceBelow >= rect.top;

      const top = placeBelow
        ? Math.max(12, Math.min(rect.bottom + 8, window.innerHeight - panelHeight - 12))
        : Math.max(12, rect.top - panelHeight - 8);

      const left = Math.max(
        12,
        Math.min(rect.left, window.innerWidth - panelWidth - 12),
      );

      setPosition({ top, left });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, view, visibleMonth, decadeStart]);

  const firstDay = startOfMonth(visibleMonth);
  const offset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
    0,
  ).getDate();

  const calendarDays = Array.from(
    { length: Math.ceil((offset + daysInMonth) / 7) * 7 },
    (_, index) => {
      const day = index - offset + 1;

      return day > 0 && day <= daysInMonth
        ? new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day)
        : null;
    },
  );

  const years = Array.from({ length: 12 }, (_, index) => decadeStart - 1 + index);

  const canGoBack = view === 'days'
    ? !minDate || new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1) >= new Date(minDate.getFullYear(), minDate.getMonth(), 1)
    : view === 'months'
      ? !minDate || visibleMonth.getFullYear() > minDate.getFullYear()
      : !minDate || decadeStart + 9 >= minDate.getFullYear();

  const canGoForward = view === 'days'
    ? !maxDate || new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1) <= new Date(maxDate.getFullYear(), maxDate.getMonth(), 1)
    : view === 'months'
      ? !maxDate || visibleMonth.getFullYear() < maxDate.getFullYear()
      : !maxDate || decadeStart <= maxDate.getFullYear();

  const navigate = (amount: number) => {
    setDirection(amount >= 0 ? 1 : -1);

    if (view === 'days') updateMonth(amount);
    if (view === 'months') updateYear(amount);
    if (view === 'years') setDecadeStart(current => current + amount * 10);
  };

  return (
    <div ref={rootRef} className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={value ? `Data selecionada: ${formatBR(value)}` : placeholder}
        onClick={openCalendar}
        className={`flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-4 py-2.5 text-left text-sm text-text shadow-sm transition-all duration-200 hover:border-brand-strong focus:outline-none focus:ring-2 focus:ring-brand-strong/20 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      >
        <span className={value ? 'text-text' : 'text-text-muted'}>
          {value ? formatBR(value) : placeholder}
        </span>

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="h-5 w-5 shrink-0 text-text-muted"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>

        {required && !value && (
          <span className="sr-only">Campo obrigatório</span>
        )}
      </button>

      {open && createPortal(
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Selecionar data"
          aria-modal="true"
          className="fixed z-[9999] w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-app-border bg-app-surface p-3 text-text shadow-[0_18px_55px_rgba(45,25,35,0.22)] animate-[calendar-in_180ms_ease-out]"
          style={{ top: position.top, left: position.left }}
        >
          <div className="flex items-center justify-between gap-2 px-1 pb-3">
            <div className="flex min-w-0 items-center gap-1">
              {view === 'days' && (
                <button
                  type="button"
                  onClick={() => setView('months')}
                  className="rounded-lg px-2 py-1.5 text-sm font-semibold transition-colors hover:bg-app-surface-soft"
                >
                  {monthNames[visibleMonth.getMonth()]}
                </button>
              )}

              {view !== 'years' && (
                <button
                  type="button"
                  onClick={() => {
                    setDecadeStart(Math.floor(visibleMonth.getFullYear() / 10) * 10);
                    setView('years');
                  }}
                  className="rounded-lg px-2 py-1.5 text-sm font-semibold transition-colors hover:bg-app-surface-soft"
                >
                  {visibleMonth.getFullYear()}
                </button>
              )}

              {view === 'years' && (
                <span className="px-2 py-1.5 text-sm font-semibold">
                  {decadeStart}–{decadeStart + 9}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Anterior"
                disabled={!canGoBack}
                onClick={() => navigate(-1)}
                className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 disabled:opacity-30"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m15 18-6-6 6-6" />
                </svg>
              </button>

              <button
                type="button"
                aria-label="Próximo"
                disabled={!canGoForward}
                onClick={() => navigate(1)}
                className="grid h-8 w-8 place-items-center rounded-full transition-colors hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 disabled:opacity-30"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </button>
            </div>
          </div>

          <div
            key={`${view}-${visibleMonth.getFullYear()}-${visibleMonth.getMonth()}-${decadeStart}`}
            className={`transition-all duration-200 ease-out ${direction >= 0 ? 'animate-[calendar-next_180ms_ease-out]' : 'animate-[calendar-prev_180ms_ease-out]'}`}
          >
            {view === 'days' && (
              <>
                <div className="mb-1 grid grid-cols-7" role="row">
                  {weekDays.map(day => (
                    <div
                      key={day}
                      role="columnheader"
                      className="py-2 text-center text-[11px] font-semibold text-text-muted"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-y-1" role="grid" aria-label={`${monthNames[visibleMonth.getMonth()]} de ${visibleMonth.getFullYear()}`}>
                  {calendarDays.map((date, index) => {
                    if (!date) {
                      return <div key={`empty-${index}`} role="gridcell" aria-hidden="true" />;
                    }

                    const selected = !!selectedDate && sameDay(date, selectedDate);
                    const isToday = sameDay(date, today);
                    const unavailable = isDisabled(date);

                    return (
                      <div key={toISO(date)} role="gridcell">
                        <button
                          data-date={toISO(date)}
                          type="button"
                          disabled={unavailable}
                          aria-label={date.toLocaleDateString('pt-BR')}
                          aria-pressed={selected}
                          aria-current={isToday ? 'date' : undefined}
                          onClick={() => selectDate(date)}
                          className={`relative mx-auto grid h-9 w-9 place-items-center rounded-full text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/40
                            ${selected ? 'bg-brand-strong font-semibold text-white shadow-sm' : 'text-text hover:bg-app-surface-soft'}
                            ${isToday && !selected ? 'border border-brand-strong font-semibold text-brand-strong' : ''}
                            ${unavailable ? 'cursor-not-allowed opacity-25 hover:bg-transparent' : ''}
                          `}
                        >
                          {date.getDate()}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {view === 'months' && (
              <div className="grid grid-cols-3 gap-2 py-2">
                {monthNames.map((monthName, index) => {
                  const blocked =
                    (!!minDate && visibleMonth.getFullYear() === minDate.getFullYear() && index < minDate.getMonth()) ||
                    (!!maxDate && visibleMonth.getFullYear() === maxDate.getFullYear() && index > maxDate.getMonth());

                  const selected =
                    visibleMonth.getMonth() === index &&
                    visibleMonth.getFullYear() === (selectedDate?.getFullYear() ?? visibleMonth.getFullYear());

                  return (
                    <button
                      key={monthName}
                      type="button"
                      disabled={blocked}
                      aria-pressed={selected}
                      onClick={() => selectMonth(index)}
                      className={`rounded-xl py-3 text-xs font-medium transition-all duration-150 hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 disabled:cursor-not-allowed disabled:opacity-30 ${selected ? 'bg-brand-strong text-white hover:bg-brand-strong' : 'text-text'}`}
                    >
                      {monthName.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            )}

            {view === 'years' && (
              <div className="grid grid-cols-3 gap-2 py-2">
                {years.map(year => {
                  const blocked =
                    (!!minDate && year < minDate.getFullYear()) ||
                    (!!maxDate && year > maxDate.getFullYear());

                  const selected = selectedDate?.getFullYear() === year;

                  return (
                    <button
                      key={year}
                      type="button"
                      disabled={blocked}
                      aria-pressed={selected}
                      onClick={() => selectYear(year)}
                      className={`rounded-xl py-3 text-sm font-medium transition-all duration-150 hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 disabled:cursor-not-allowed disabled:opacity-30 ${selected ? 'bg-brand-strong text-white hover:bg-brand-strong' : 'text-text'}`}
                    >
                      {year}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-app-border px-1 pt-3">
            <button
              type="button"
              onClick={() => selectDate(today)}
              disabled={isDisabled(today)}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-brand-strong transition-colors hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30 disabled:opacity-30"
            >
              Hoje
            </button>

            <button
              type="button"
              onClick={closeCalendar}
              className="rounded-lg px-3 py-2 text-xs font-medium text-text-muted transition-colors hover:bg-app-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong/30"
            >
              Fechar
            </button>
          </div>
        </div>,
        document.body,
      )}

      <style>{`
        @keyframes calendar-in {
          from { opacity: 0; transform: translateY(7px) scale(.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes calendar-next {
          from { opacity: 0; transform: translateX(9px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes calendar-prev {
          from { opacity: 0; transform: translateX(-9px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
};