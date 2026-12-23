import React from 'react';
import { Bell, X } from 'lucide-react';
import { AppPopupModal } from './AppPopupModal';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const notifications: Array<{
    id: string | number;
    title: string;
    desc: string;
    time: string;
    unread: boolean;
  }> = [];

  if (notifications.length === 0) {
    return (
      <AppPopupModal
        isOpen={isOpen}
        onClose={onClose}
        variant="info"
        illustration="starburst"
        title="No notifications"
        description="You're all caught up. Project updates, task assignments, and alerts will appear here when available."
        primaryLabel="Got it"
        onPrimary={onClose}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[380px] rounded-[30px] bg-[#FAFAFA] border border-black/[0.06] p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.2)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative h-[132px] rounded-[22px] border border-black/[0.05] overflow-hidden flex items-center justify-center bg-[#FFFFFF]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, rgba(9,9,11,0.035) 0px, rgba(9,9,11,0.035) 1px, transparent 1px, transparent 6px)',
          }}
        >
          <svg
            viewBox="0 0 360 140"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <path d="M164 0 C158 64 126 105 68 140" fill="none" stroke="rgba(9,9,11,0.45)" strokeWidth="1.2" />
            <path d="M196 0 C202 64 234 105 292 140" fill="none" stroke="rgba(9,9,11,0.45)" strokeWidth="1.2" />
            <path d="M134 0 C122 60 80 90 0 96" fill="none" stroke="rgba(9,9,11,0.14)" strokeWidth="1" />
            <path d="M226 0 C238 60 280 90 360 96" fill="none" stroke="rgba(9,9,11,0.14)" strokeWidth="1" />
          </svg>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications"
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white border border-black/[0.08] text-slate-600 hover:text-black flex items-center justify-center shadow-sm"
          >
            <X className="w-4 h-4 stroke-[2.2]" />
          </button>
          <div className="relative z-10 w-14 h-14 rounded-2xl bg-[#09090B] text-white flex items-center justify-center shadow-[0_12px_20px_rgba(0,0,0,0.22)]">
            <Bell className="w-7 h-7" />
          </div>
        </div>

        <div className="px-3 pt-4 pb-2">
          <h3 className="font-bold text-[#09090B] text-[19px] tracking-tight mb-2.5">Notifications</h3>
          <div className="space-y-2 max-h-[50vh] overflow-y-auto">
            {notifications.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border transition-all ${
                  item.unread
                    ? 'bg-white border-black/10'
                    : 'bg-white/70 border-slate-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#09090B]">{item.title}</h4>
                  <span className="text-[11px] text-slate-400 flex-shrink-0">{item.time}</span>
                </div>
                <p className="text-xs text-[#52525B] mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full mt-4 py-3.5 px-5 rounded-full bg-[#09090B] hover:bg-[#1E1E22] text-white text-sm font-semibold transition-all"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
