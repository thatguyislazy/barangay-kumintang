import { useState, useEffect, useRef } from "react";
import { Menu, Bell, Package, CalendarClock, AlertTriangle, X } from "lucide-react";
import { medicineService } from "../../services/medicineService";
import { appointmentService } from "../../services/appointmentService";
import type { Medicine } from "../../types/medicine";
import type { Appointment } from "../../types/appointment";

interface AdminHeaderProps {
  title: string;
  description?: string;
  onMenuClick: () => void;
}

interface NotifItem {
  id: string;
  type: "out_of_stock" | "low_stock" | "expiring" | "pending_appointment";
  message: string;
  detail?: string;
}

export function AdminHeader({ title, description, onMenuClick }: AdminHeaderProps) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  async function fetchNotifications() {
    setLoading(true);
    try {
      const [medicines, appointments] = await Promise.all([
        medicineService.list(),
        appointmentService.list(),
      ]);

      const items: NotifItem[] = [];

      (medicines as Medicine[]).forEach((med) => {
        if (med.status === "Out of Stock") {
          items.push({
            id: `oos-${med.id}`,
            type: "out_of_stock",
            message: `${med.name} is OUT OF STOCK`,
            detail: `${med.quantity} ${med.unit} remaining`,
          });
        } else if (med.status === "Low Stock") {
          items.push({
            id: `low-${med.id}`,
            type: "low_stock",
            message: `${med.name} is running Low Stock`,
            detail: `Only ${med.quantity} ${med.unit} left`,
          });
        } else if (med.status === "Expiring Soon") {
          items.push({
            id: `exp-${med.id}`,
            type: "expiring",
            message: `${med.name} is Expiring Soon`,
            detail: `Expiry: ${med.expirationDate}`,
          });
        }
      });

      (appointments as Appointment[]).forEach((appt) => {
        if (appt.status === "Pending") {
          items.push({
            id: `appt-${appt.id}`,
            type: "pending_appointment",
            message: `Pending appointment: ${appt.firstName} ${appt.lastName}`,
            detail: `${appt.date} at ${appt.time}`,
          });
        }
      });

      setNotifications(items);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) fetchNotifications();
  }, [open]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const unreadCount = notifications.length;

  const iconFor = (type: NotifItem["type"]) => {
    if (type === "out_of_stock") return <Package className="h-4 w-4 text-red-500" />;
    if (type === "low_stock") return <Package className="h-4 w-4 text-amber-500" />;
    if (type === "expiring") return <AlertTriangle className="h-4 w-4 text-orange-500" />;
    return <CalendarClock className="h-4 w-4 text-blue-500" />;
  };

  const colorFor = (type: NotifItem["type"]) => {
    if (type === "out_of_stock") return "border-l-red-500 bg-red-50/60 dark:bg-red-950/20";
    if (type === "low_stock") return "border-l-amber-500 bg-amber-50/60 dark:bg-amber-950/20";
    if (type === "expiring") return "border-l-orange-500 bg-orange-50/60 dark:bg-orange-950/20";
    return "border-l-blue-500 bg-blue-50/60 dark:bg-blue-950/20";
  };

  return (
    <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-surface-border bg-white/90 px-5 py-4 backdrop-blur-md dark:border-white/10 dark:bg-navy-950/90 lg:px-8">
      <button
        onClick={onMenuClick}
        aria-label="Open sidebar"
        className="rounded-lg border border-surface-border p-2 text-ink-700 dark:border-white/15 dark:text-white lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex-1">
        <h1 className="font-display text-lg font-bold text-navy-900 dark:text-white sm:text-xl">
          {title}
        </h1>
        {description && (
          <p className="text-xs text-ink-500 dark:text-white/50 sm:text-sm">{description}</p>
        )}
      </div>

      {/* Notification Bell */}
      <div className="relative" ref={panelRef}>
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Notifications"
          className="relative rounded-lg border border-surface-border p-2 text-ink-700 transition-colors hover:bg-slate-100 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-black text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl dark:border-white/10 dark:bg-navy-900 sm:w-96">
            {/* Panel header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-white/10">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                System Notifications
              </span>
              <button
                onClick={() => setOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-white/60 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[400px] overflow-y-auto">
              {loading ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-white/50">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-white/50">
                  No active alerts — all systems normal.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-white/5">
                  {notifications.map((n) => (
                    <li
                      key={n.id}
                      className={`flex items-start gap-3 border-l-4 px-4 py-3 ${colorFor(n.type)}`}
                    >
                      <span className="mt-0.5 shrink-0">{iconFor(n.type)}</span>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                          {n.message}
                        </p>
                        {n.detail && (
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-white/50">
                            {n.detail}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {notifications.length > 0 && (
              <div className="border-t border-slate-200 px-4 py-2 dark:border-white/10">
                <p className="text-[11px] text-slate-400 dark:text-white/40">
                  {unreadCount} active alert{unreadCount !== 1 ? "s" : ""} · Click bell to refresh
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
