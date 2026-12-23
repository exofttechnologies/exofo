import React, { useState, useRef, useEffect } from 'react';
import { User, Users, ChevronDown, Check, Search, X } from 'lucide-react';
import { ProjectEmployee } from '../../types';

interface EmployeeDropdownProps {
  employees: ProjectEmployee[];
  selectedEmployeeId?: string;
  onSelect?: (employee: ProjectEmployee | null) => void;
  multiple?: boolean;
  selectedEmployees?: ProjectEmployee[];
  onChangeMultiple?: (employees: ProjectEmployee[]) => void;
  label?: string;
  placeholder?: string;
}

function norm(val?: string): string {
  return String(val || '').trim().toLowerCase();
}

export function isSameEmployee(a: Partial<ProjectEmployee>, b: Partial<ProjectEmployee>): boolean {
  const aKeys = [norm(a.id), norm(a.employeeId), norm(a.email)].filter(Boolean);
  const bKeys = new Set([norm(b.id), norm(b.employeeId), norm(b.email)].filter(Boolean));
  if (aKeys.some((k) => bKeys.has(k))) return true;
  if (a.name && b.name && norm(a.name) === norm(b.name)) return true;
  return false;
}

function getInitials(emp: Partial<ProjectEmployee>): string {
  if (emp.initials && emp.initials.trim()) return emp.initials.trim().toUpperCase();
  const parts = String(emp.name || '?').trim().split(/\s+/);
  return parts.length >= 2
    ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    : parts[0].substring(0, 2).toUpperCase();
}

export const EmployeeDropdown: React.FC<EmployeeDropdownProps> = ({
  employees,
  selectedEmployeeId,
  onSelect,
  multiple = false,
  selectedEmployees = [],
  onChangeMultiple,
  label,
  placeholder,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const resolvedLabel =
    label ?? (multiple ? 'Assign Employees (Optional)' : 'Assign Employee (Optional)');

  const selectedEmployee = !multiple
    ? employees.find(
        (e) =>
          norm(e.id) === norm(selectedEmployeeId) ||
          norm(e.employeeId) === norm(selectedEmployeeId) ||
          norm(e.email) === norm(selectedEmployeeId)
      )
    : undefined;

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const query = search.trim().toLowerCase();
  const filteredEmployees = employees.filter((e) => {
    if (!query) return true;
    return (
      String(e.name || '').toLowerCase().includes(query) ||
      String(e.id || '').toLowerCase().includes(query) ||
      String(e.employeeId || '').toLowerCase().includes(query) ||
      String(e.designation || '').toLowerCase().includes(query) ||
      String(e.email || '').toLowerCase().includes(query)
    );
  });

  const isSelectedInMultiple = (emp: ProjectEmployee) =>
    selectedEmployees.some((sel) => isSameEmployee(sel, emp));

  const toggleEmployee = (emp: ProjectEmployee) => {
    if (!onChangeMultiple) return;
    if (isSelectedInMultiple(emp)) {
      onChangeMultiple(selectedEmployees.filter((sel) => !isSameEmployee(sel, emp)));
    } else {
      onChangeMultiple([...selectedEmployees, emp]);
    }
  };

  const removeEmployee = (emp: ProjectEmployee, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onChangeMultiple) return;
    onChangeMultiple(selectedEmployees.filter((sel) => !isSameEmployee(sel, emp)));
  };

  const clearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (multiple) {
      onChangeMultiple?.([]);
    } else {
      onSelect?.(null);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-xs font-bold text-slate-700 mb-1.5">
        {resolvedLabel}
      </label>

      {/* Selector Button */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className="w-full min-h-[46px] flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200/90 text-left text-xs sm:text-sm text-slate-800 shadow-2xs hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 cursor-pointer transition-all"
      >
        <div className="flex-1 min-w-0">
          {multiple ? (
            selectedEmployees.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {selectedEmployees.map((emp) => {
                  const chipKey = emp.id || emp.employeeId || emp.email || emp.name;
                  return (
                    <span
                      key={chipKey}
                      className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-900 max-w-full"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#09090B] text-white flex items-center justify-center text-[9px] font-bold flex-shrink-0">
                        {getInitials(emp)}
                      </span>
                      <span className="truncate max-w-[140px]">{emp.name}</span>
                      <button
                        type="button"
                        onClick={(e) => removeEmployee(emp, e)}
                        className="p-0.5 rounded-full text-slate-400 hover:text-slate-900 hover:bg-slate-200 transition-colors"
                        title={`Remove ${emp.name}`}
                        aria-label={`Remove ${emp.name}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-400 py-0.5">
                <Users className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">
                  {placeholder || 'Select one or more employees'}
                </span>
              </div>
            )
          ) : selectedEmployee ? (
            <div className="flex items-center gap-2.5 truncate">
              <div className="w-6 h-6 rounded-full bg-[#09090B] text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                {getInitials(selectedEmployee)}
              </div>
              <div className="truncate">
                <span className="font-bold text-slate-900">{selectedEmployee.name}</span>
                <span className="text-slate-400 text-xs ml-1.5">
                  ({selectedEmployee.employeeId || selectedEmployee.id}
                  {selectedEmployee.designation ? ` • ${selectedEmployee.designation}` : ''})
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-400 py-0.5">
              <User className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">
                {placeholder || 'Select an employee or leave unassigned'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {((multiple && selectedEmployees.length > 0) || (!multiple && selectedEmployee)) && (
            <button
              type="button"
              onClick={clearAll}
              className="p-1 rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100"
              title={multiple ? 'Clear all assignees' : 'Remove employee assignment'}
              aria-label={multiple ? 'Clear all assignees' : 'Remove employee assignment'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl bg-white border border-slate-200/90 shadow-xl overflow-hidden animate-fade-in">
          {/* Search Box */}
          <div className="p-2.5 border-b border-slate-100 bg-slate-50/50">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, ID, email, or role..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-800 focus:outline-none focus:ring-1 focus:ring-slate-900"
                autoFocus
              />
            </div>
          </div>

          {/* List Options */}
          <div className="max-h-60 overflow-y-auto p-1.5 space-y-1">
            {!multiple && (
              <button
                type="button"
                onClick={() => {
                  onSelect?.(null);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors ${
                  !selectedEmployeeId ? 'bg-slate-100 text-black font-bold' : 'hover:bg-slate-50 text-slate-600'
                }`}
              >
                <span className="italic">No employee assigned (Unassigned)</span>
                {!selectedEmployeeId && <Check className="w-4 h-4 text-black" />}
              </button>
            )}

            {filteredEmployees.map((emp) => {
              const isSelected = multiple
                ? isSelectedInMultiple(emp)
                : Boolean(selectedEmployee && isSameEmployee(selectedEmployee, emp));
              const displayId = emp.employeeId || emp.id;

              return (
                <button
                  key={emp.id || emp.employeeId || emp.email}
                  type="button"
                  onClick={() => {
                    if (multiple) {
                      toggleEmployee(emp);
                    } else {
                      onSelect?.(emp);
                      setIsOpen(false);
                    }
                  }}
                  className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-xl text-left text-xs transition-colors ${
                    isSelected ? 'bg-slate-100 text-black font-bold' : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {multiple && (
                      <span
                        className={`w-4 h-4 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#09090B] border-[#09090B] text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    )}
                    <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                      {getInitials(emp)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{emp.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {displayId}
                        {emp.designation ? ` • ${emp.designation}` : ''}
                      </p>
                    </div>
                  </div>

                  {!multiple && isSelected && <Check className="w-4 h-4 text-black flex-shrink-0" />}
                </button>
              );
            })}

            {filteredEmployees.length === 0 && (
              <div className="p-4 text-center text-xs text-slate-400">
                No matching employees found.
              </div>
            )}
          </div>

          {/* Multi-select footer */}
          {multiple && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-slate-100 bg-slate-50/70">
              <span className="text-[11px] font-semibold text-slate-500">
                {selectedEmployees.length} selected
              </span>
              <div className="flex items-center gap-2">
                {selectedEmployees.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAll}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
                  >
                    Clear all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-3.5 py-1 rounded-full bg-[#09090B] hover:bg-[#1E1E22] text-white text-[11px] font-bold transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
