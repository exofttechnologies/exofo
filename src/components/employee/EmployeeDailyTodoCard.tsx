import React, { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2, X } from 'lucide-react';
import { DailyTodoItem, todoService } from '../../services/todoService';

interface EmployeeDailyTodoCardProps {
  selectedDate: string; // YYYY-MM-DD
  onDatesChanged?: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatCurrentTime(): string {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function formatHeadingForDate(isoDate: string): string {
  if (isoDate === getTodayIso()) return 'Tasks for Today';
  const [y, m, d] = isoDate.split('-').map(Number);
  const parsed = new Date(y, (m || 1) - 1, d || 1);
  if (Number.isNaN(parsed.getTime())) return 'Tasks for Today';
  return `Tasks for ${parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })}`;
}

export const EmployeeDailyTodoCard: React.FC<EmployeeDailyTodoCardProps> = ({
  selectedDate,
  onDatesChanged,
}) => {
  const [todos, setTodos] = useState<DailyTodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeText, setTimeText] = useState(formatCurrentTime);
  const [isAdding, setIsAdding] = useState(false);
  const [isManaging, setIsManaging] = useState(false);
  const [newText, setNewText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Live clock (matches reference "14:17")
  useEffect(() => {
    const id = window.setInterval(() => setTimeText(formatCurrentTime()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Load todos whenever selectedDate changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setIsAdding(false);
    setIsManaging(false);
    setNewText('');

    todoService
      .getTodos(selectedDate)
      .then((list) => {
        if (active) setTodos(list);
      })
      .catch((err: any) => {
        if (active) setError(err.message || 'Could not load to-do list.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate]);

  useEffect(() => {
    if (isAdding) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isAdding]);

  const handleAddSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) {
      setIsAdding(false);
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      const created = await todoService.createTodo(selectedDate, trimmed);
      setTodos((prev) => [...prev, created]);
      setNewText('');
      setIsAdding(false);
      onDatesChanged?.();
    } catch (err: any) {
      setError(err.message || 'Failed to add to-do item.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (item: DailyTodoItem) => {
    const nextCompleted = !item.completed;
    setTodos((prev) =>
      prev.map((t) => (t.id === item.id ? { ...t, completed: nextCompleted } : t))
    );
    try {
      setError(null);
      await todoService.updateTodo(item.id, { completed: nextCompleted });
    } catch (err: any) {
      // Revert optimistic update on failure
      setTodos((prev) =>
        prev.map((t) => (t.id === item.id ? { ...t, completed: item.completed } : t))
      );
      setError(err.message || 'Failed to update item.');
    }
  };

  const handleDelete = async (id: string) => {
    const previous = todos;
    setTodos((prev) => prev.filter((t) => t.id !== id));
    try {
      setError(null);
      await todoService.deleteTodo(id);
      onDatesChanged?.();
    } catch (err: any) {
      setTodos(previous);
      setError(err.message || 'Failed to delete item.');
    }
  };

  const handleHeaderAction = () => {
    if (isAdding) {
      handleAddSubmit();
      return;
    }
    setIsManaging((prev) => !prev);
  };

  return (
    <section aria-label="Daily Reminders and To-Do List" className="w-full mb-7 select-none">
      {/* Squircle Reminders Card matching reference image */}
      <div className="relative w-full rounded-[32px] overflow-hidden shadow-[0_18px_42px_rgba(28,25,23,0.1)] border border-black/[0.04] bg-[#FFF9F0]">
        {/* Matte Black Gradient Header Strip */}
        <div
          className="px-6 pt-5 pb-10 flex items-start justify-between gap-3"
          style={{
            background:
              'linear-gradient(155deg, #2B2D30 0%, #1C1D1F 55%, #121315 100%)',
          }}
        >
          <div>
            <p className="text-[14px] font-bold text-white leading-tight tracking-tight">
              Reminders
            </p>
            <p className="text-[12.5px] font-medium text-white/65 mt-0.5 tabular-nums">
              {timeText}
            </p>
          </div>

          <button
            type="button"
            onClick={handleHeaderAction}
            className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/15 text-white text-xs font-bold transition-all active:scale-95"
          >
            {isAdding || isManaging ? 'Done' : 'Done'}
          </button>
        </div>

        {/* Overlapping Warm Cream Checklist Body */}
        <div className="relative -mt-6 rounded-t-[28px] bg-[#FFF9F0] px-6 pt-6 pb-6 min-h-[210px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-[22px] sm:text-[24px] font-extrabold text-[#1C1917] tracking-tight leading-tight">
                {formatHeadingForDate(selectedDate)}
              </h2>
              {isManaging && (
                <span className="text-[11px] font-semibold text-[#78716C] whitespace-nowrap">
                  Tap trash to remove
                </span>
              )}
            </div>

            {error && (
              <div className="mb-3 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {error}
              </div>
            )}

            {loading ? (
              <div className="space-y-3 animate-pulse pr-14">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#E7E5E4]" />
                    <div className="h-3.5 w-44 rounded-full bg-[#E7E5E4]" />
                  </div>
                ))}
              </div>
            ) : (
              <ul className="space-y-3 pr-14">
                {todos.length === 0 && !isAdding && (
                  <li className="text-[13.5px] font-medium text-[#A8A29E] py-2">
                    No personal tasks yet. Tap <span className="font-bold text-[#1C1917]">+</span> to plan your day.
                  </li>
                )}

                {todos.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggle(item)}
                      className="flex items-center gap-3 text-left min-w-0 flex-1 group active:scale-[0.99] transition-transform"
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
                          item.completed
                            ? 'bg-[#1C1917] text-white'
                            : 'border-[1.6px] border-[#A8A29E] bg-transparent group-hover:border-[#1C1917]'
                        }`}
                      >
                        {item.completed && <Check className="w-3 h-3 stroke-[3.2]" />}
                      </span>
                      <span
                        className={`text-[14.5px] leading-snug break-words min-w-0 transition-colors ${
                          item.completed
                            ? 'text-[#1C1917] font-semibold'
                            : 'text-[#78716C] font-medium group-hover:text-[#1C1917]'
                        }`}
                      >
                        {item.text}
                      </span>
                    </button>

                    {isManaging && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Delete ${item.text}`}
                        className="w-7 h-7 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center flex-shrink-0 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {/* Inline Add New To-Do Input */}
            {isAdding && (
              <form onSubmit={handleAddSubmit} className="mt-3.5 pr-14 flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-full border-[1.6px] border-[#1C1917] flex-shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Write a task for today..."
                  maxLength={200}
                  disabled={isSaving}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsAdding(false);
                      setNewText('');
                    }
                  }}
                  className="flex-1 min-w-0 bg-white/90 border border-[#E7E5E4] rounded-xl px-3 py-2 text-base sm:text-sm font-medium text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none focus:border-[#1C1917]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setNewText('');
                  }}
                  aria-label="Cancel adding task"
                  className="w-8 h-8 rounded-full bg-black/[0.05] hover:bg-black/[0.1] text-[#57534E] flex items-center justify-center flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>

          {/* Floating Bottom-Right Circular + Button */}
          <button
            type="button"
            onClick={() => {
              if (isAdding) {
                handleAddSubmit();
              } else {
                setIsManaging(false);
                setIsAdding(true);
              }
            }}
            disabled={isSaving}
            aria-label={isAdding ? 'Save to-do item' : 'Add to-do item'}
            className="absolute bottom-5 right-5 w-11 h-11 rounded-full bg-[#FFFDF9] hover:bg-white border border-[#EFE7D8] shadow-[0_6px_18px_rgba(28,25,23,0.08)] flex items-center justify-center text-[#1C1917] transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            {isAdding && newText.trim() ? (
              <Check className="w-5 h-5 stroke-[2.2]" />
            ) : (
              <Plus className="w-5 h-5 stroke-[1.9]" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
