import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role="alert"
      className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-sm z-50 flex items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 shadow-lg transition-all duration-200 ${
        isError ? 'border-rose-200' : 'border-emerald-200'
      }`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isError
            ? 'bg-rose-50 text-rose-600'
            : 'bg-emerald-50 text-emerald-600'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p
          className={`text-xs font-semibold ${
            isError ? 'text-rose-700' : 'text-emerald-700'
          }`}
        >
          {isError ? 'Action Failed' : 'Success'}
        </p>
        <p className="text-sm font-medium text-slate-800">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close notification"
        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
