import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  HeartPulse,
  ClipboardList,
  Pencil,
  Trash2,
  Sunrise,
  Coffee,
  UtensilsCrossed,
  MoonStar,
  Calendar,
  Activity,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import * as reportService from '../services/reportService';
import * as readingService from '../services/readingService';
import {
  TIME_SLOTS,
  getTodayDate,
  formatDisplayDate,
  getGlucoseStatus,
} from '../utils/constants';
import ReadingModal from '../components/readings/ReadingModal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Toast from '../components/common/Toast';

const SLOT_META = {
  'Morning (fasting)': {
    icon: Sunrise,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-100',
  },
  'After breakfast': {
    icon: Coffee,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-100',
  },
  'After lunch': {
    icon: UtensilsCrossed,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  'After dinner': {
    icon: MoonStar,
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

function HealthIllustration() {
  return (
    <div
      aria-hidden="true"
      className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-teal-200/80 bg-white text-teal-700 shadow-2xs sm:flex"
    >
      <svg
        viewBox="0 0 36 36"
        className="h-7 w-7"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M18 4.5C18 4.5 8.5 14.5 8.5 21.5C8.5 26.7467 12.7533 31 18 31C23.2467 31 27.5 26.7467 27.5 21.5C27.5 14.5 18 4.5 18 4.5Z"
          fill="#CCFBF1"
          stroke="#0F766E"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M11.5 21.5H14.8L16.8 17.5L19.4 25L21.3 21.5H24.5"
          stroke="#0F766E"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [defaultSlot, setDefaultSlot] = useState(TIME_SLOTS[0]);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchDailyReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reportService.getDailyReport(selectedDate);
      setReport(res.data);
    } catch {
      showToast('Failed to load daily readings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchDailyReport();
  }, [fetchDailyReport]);

  const handleOpenAdd = (slot = TIME_SLOTS[0]) => {
    setEditingReading(null);
    setDefaultSlot(slot);
    setModalOpen(true);
  };

  const handleOpenEdit = (reading) => {
    setEditingReading(reading);
    setModalOpen(true);
  };

  const handleSaveReading = async (payload) => {
    if (editingReading) {
      await readingService.updateReading(editingReading.id, payload);
      showToast('Reading updated successfully.');
    } else {
      await readingService.createReading(payload);
      showToast('Reading added successfully.');
    }
    await fetchDailyReport();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await readingService.deleteReading(deleteTarget.id);
      showToast('Reading deleted successfully.');
      setDeleteTarget(null);
      await fetchDailyReport();
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to delete reading.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  const readingsBySlot = {};
  (report?.readings || []).forEach((r) => {
    readingsBySlot[r.time_slot] = r;
  });

  const statCards = [
    {
      label: 'Highest Glucose',
      value:
        report?.highest !== null && report?.highest !== undefined
          ? `${report.highest} mg/dl`
          : '—',
      icon: ArrowUpRight,
      accent: 'text-rose-600 bg-rose-50 border-rose-100',
    },
    {
      label: 'Lowest Glucose',
      value:
        report?.lowest !== null && report?.lowest !== undefined
          ? `${report.lowest} mg/dl`
          : '—',
      icon: ArrowDownRight,
      accent: 'text-teal-700 bg-teal-50 border-teal-100',
    },
    {
      label: 'Average Glucose',
      value:
        report?.average !== null && report?.average !== undefined
          ? `${report.average} mg/dl`
          : '—',
      icon: HeartPulse,
      accent: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Total Readings',
      value: `${report?.totalReadings ?? 0} / 4`,
      icon: ClipboardList,
      accent: 'text-slate-700 bg-slate-100 border-slate-200',
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Welcome Banner & Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-teal-100 bg-gradient-to-r from-teal-50/70 via-white to-white p-5 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <HealthIllustration />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Hello, {user?.name?.split(' ')[0] || 'there'}
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              Daily glucose overview for{' '}
              <span className="font-semibold text-teal-800">
                {formatDisplayDate(selectedDate)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-700" />
            <input
              id="dashboard-date"
              name="dashboard-date"
              type="date"
              aria-label="Select date"
              max={getTodayDate()}
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:border-teal-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 sm:w-auto"
            />
          </div>
          <button
            type="button"
            onClick={() => handleOpenAdd(TIME_SLOTS[0])}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-all duration-150 hover:bg-teal-800 hover:shadow-xs active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <Plus className="h-4 w-4" />
            Add Reading
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all duration-200 hover:border-slate-300 hover:shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">
                {label}
              </span>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl border ${accent}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">
              {loading ? '...' : value}
            </p>
          </div>
        ))}
      </div>

      {/* Daily Slots */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Daily Reading Slots
            </h2>
            <p className="text-sm text-slate-500">
              Record up to four readings per day across your meal schedule.
            </p>
          </div>
        </div>

        {!loading && report?.totalReadings === 0 && (
          <div className="mb-5 flex items-center gap-3 rounded-xl border border-dashed border-teal-200 bg-teal-50/40 px-4 py-3 text-sm text-slate-600">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
              <Activity className="h-4 w-4" />
            </div>
            <p>
              No readings logged for{' '}
              <span className="font-medium text-slate-800">
                {formatDisplayDate(selectedDate)}
              </span>{' '}
              yet. Choose any time slot below to add your first reading.
            </p>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {TIME_SLOTS.map((slot) => {
              const reading = readingsBySlot[slot];
              const meta = SLOT_META[slot] || {
                icon: Activity,
                badgeClass: 'bg-teal-50 text-teal-700 border-teal-100',
              };
              const SlotIcon = meta.icon;
              const status = reading
                ? getGlucoseStatus(reading.glucose_value)
                : null;

              return (
                <div
                  key={slot}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-all duration-150 ${
                    reading
                      ? 'border-slate-200 bg-white hover:border-slate-300'
                      : 'border-dashed border-slate-300 bg-slate-50/60 hover:border-teal-300 hover:bg-teal-50/20'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                        reading
                          ? meta.badgeClass
                          : 'border-slate-200 bg-white text-slate-400'
                      }`}
                    >
                      <SlotIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {slot}
                      </p>
                      {reading ? (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="text-lg font-bold text-slate-900">
                            {reading.glucose_value}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              mg/dl
                            </span>
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${status.color}`}
                          >
                            {status.label}
                          </span>
                        </div>
                      ) : (
                        <p className="mt-0.5 text-xs text-slate-500">
                          No reading recorded
                        </p>
                      )}
                    </div>
                  </div>

                  {reading ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(reading)}
                        aria-label={`Edit ${slot} reading`}
                        className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-700"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(reading)}
                        aria-label={`Delete ${slot} reading`}
                        className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleOpenAdd(slot)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-all duration-150 hover:bg-teal-100 active:scale-[0.98]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ReadingModal
        open={modalOpen}
        initialData={editingReading}
        defaultDate={selectedDate}
        defaultSlot={defaultSlot}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveReading}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Reading"
        message={`Are you sure you want to delete your ${deleteTarget?.time_slot} reading (${deleteTarget?.glucose_value} mg/dl)?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
