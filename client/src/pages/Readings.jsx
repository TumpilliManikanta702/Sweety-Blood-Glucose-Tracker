import { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CalendarX,
} from 'lucide-react';
import * as readingService from '../services/readingService';
import {
  formatDisplayDate,
  getGlucoseStatus,
  getTodayDate,
} from '../utils/constants';
import ReadingModal from '../components/readings/ReadingModal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Toast from '../components/common/Toast';

export default function Readings() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [filterDate, setFilterDate] = useState('');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchReadings = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, sortOrder };
      if (filterDate) params.date = filterDate;
      const res = await readingService.getReadings(params);
      setReadings(res.data.readings);
      setPagination(res.data.pagination);
    } catch {
      showToast('Failed to load readings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, sortOrder, filterDate]);

  useEffect(() => {
    fetchReadings();
  }, [fetchReadings]);

  const handleSave = async (payload) => {
    if (editingReading) {
      await readingService.updateReading(editingReading.id, payload);
      showToast('Reading updated successfully.');
    } else {
      await readingService.createReading(payload);
      showToast('Reading added successfully.');
    }
    await fetchReadings();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await readingService.deleteReading(deleteTarget.id);
      showToast('Reading deleted successfully.');
      setDeleteTarget(null);
      await fetchReadings();
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to delete reading.',
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            All Readings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View, filter, edit, and manage your blood glucose history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingReading(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition-all duration-150 hover:bg-teal-800 hover:shadow-xs active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-teal-500 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Add Reading
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <label
            htmlFor="filter-date"
            className="text-sm font-medium text-slate-700"
          >
            Filter by date:
          </label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-700" />
            <input
              id="filter-date"
              name="filter-date"
              type="date"
              max={getTodayDate()}
              value={filterDate}
              onChange={(e) => {
                setFilterDate(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm font-medium text-slate-700 transition-colors hover:border-teal-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>
          {filterDate && (
            <button
              type="button"
              onClick={() => {
                setFilterDate('');
                setPage(1);
              }}
              className="rounded-lg px-2 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50"
            >
              Clear filter
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            setSortOrder((prev) => (prev === 'DESC' ? 'ASC' : 'DESC'))
          }
          className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-700 transition-all duration-150 hover:bg-slate-100 active:scale-[0.98] sm:self-auto"
        >
          <ArrowUpDown className="h-4 w-4 text-teal-700" />
          Date: {sortOrder === 'DESC' ? 'Newest first' : 'Oldest first'}
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Loading readings...
          </div>
        ) : readings.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
              <CalendarX className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-800">
              No readings found
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {filterDate
                ? 'No readings match this date. Clear the filter or add a new reading.'
                : 'Start by adding your first blood glucose reading to build your log.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Date</th>
                  <th className="px-6 py-3.5">Time Slot</th>
                  <th className="px-6 py-3.5">Glucose Value</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {readings.map((r) => {
                  const status = getGlucoseStatus(r.glucose_value);
                  return (
                    <tr key={r.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-900">
                        {formatDisplayDate(r.reading_date)}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-slate-600">
                        {r.time_slot}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-900">
                        {r.glucose_value}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          mg/dl
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${status.color}`}
                        >
                          {status.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReading(r);
                              setModalOpen(true);
                            }}
                            aria-label="Edit reading"
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-700"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            aria-label="Delete reading"
                            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3.5">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total}{' '}
              total)
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ReadingModal
        open={modalOpen}
        initialData={editingReading}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Reading"
        message={`Are you sure you want to delete the ${deleteTarget?.time_slot} reading on ${formatDisplayDate(deleteTarget?.reading_date)}?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
