import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import {
  TIME_SLOTS,
  GLUCOSE_MIN,
  GLUCOSE_MAX,
  getTodayDate,
} from '../../utils/constants';

export default function ReadingModal({
  open,
  initialData = null,
  defaultDate,
  defaultSlot,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialData?.id);

  const [readingDate, setReadingDate] = useState(getTodayDate());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [glucoseValue, setGlucoseValue] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setReadingDate(
        initialData?.reading_date || defaultDate || getTodayDate()
      );
      setTimeSlot(initialData?.time_slot || defaultSlot || TIME_SLOTS[0]);
      setGlucoseValue(
        initialData?.glucose_value !== undefined
          ? String(initialData.glucose_value)
          : ''
      );
      setTouched(false);
      setServerError('');
      setSubmitting(false);
    }
  }, [open, initialData, defaultDate, defaultSlot]);

  if (!open) return null;

  const getValidationError = () => {
    if (!readingDate) {
      return 'Please select a reading date.';
    }
    if (readingDate > getTodayDate()) {
      return 'Date cannot be in the future.';
    }
    if (!TIME_SLOTS.includes(timeSlot)) {
      return 'Please select a valid time slot.';
    }
    if (glucoseValue === '' || glucoseValue === null) {
      return 'Please enter a glucose value.';
    }
    const num = Number(glucoseValue);
    if (!Number.isInteger(num) || num < GLUCOSE_MIN || num > GLUCOSE_MAX) {
      return 'Value must be between 40 and 600 mg/dl.';
    }
    return '';
  };

  const validationError = getValidationError();
  const visibleError = serverError || (touched ? validationError : '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (validationError) {
      return;
    }

    setServerError('');
    setSubmitting(true);
    try {
      await onSubmit({
        reading_date: readingDate,
        time_slot: timeSlot,
        glucose_value: Number(glucoseValue),
      });
      onClose();
    } catch (err) {
      setServerError(
        err.response?.data?.message || 'Unable to save reading. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2
            id="reading-modal-title"
            className="text-lg font-semibold text-slate-900"
          >
            {isEditing ? 'Edit Glucose Reading' : 'Add Glucose Reading'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {visibleError && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {visibleError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="reading-date"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Date
            </label>
            <input
              id="reading-date"
              name="reading_date"
              type="date"
              max={getTodayDate()}
              value={readingDate}
              onChange={(e) => {
                setReadingDate(e.target.value);
                setTouched(true);
                setServerError('');
              }}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="time-slot"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Time Slot
            </label>
            <select
              id="time-slot"
              name="time_slot"
              value={timeSlot}
              onChange={(e) => {
                setTimeSlot(e.target.value);
                setServerError('');
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="glucose-value"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Glucose Value
            </label>
            <div className="relative">
              <input
                id="glucose-value"
                name="glucose_value"
                type="number"
                min={GLUCOSE_MIN}
                max={GLUCOSE_MAX}
                step="any"
                placeholder="e.g. 115"
                value={glucoseValue}
                onChange={(e) => {
                  setGlucoseValue(e.target.value);
                  setTouched(true);
                  setServerError('');
                }}
                required
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-16 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">
                mg/dl
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Whole number between 40 and 600 mg/dl.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || Boolean(validationError)}
              className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {submitting
                ? 'Saving...'
                : isEditing
                  ? 'Save Changes'
                  : 'Save Reading'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
