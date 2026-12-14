import { User, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your Sweety account details and session status.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-col items-start gap-4 border-b border-slate-100 bg-gradient-to-r from-teal-50/60 to-white p-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-teal-700 text-lg font-bold tracking-wide text-white ring-4 ring-teal-100">
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold text-slate-900">
              {user?.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
                Patient Account
              </span>
              <span className="text-xs text-slate-500">
                Active &amp; Protected
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-100 p-6 sm:grid-cols-2 sm:gap-5 sm:divide-y-0">
          <div className="flex items-start gap-3 pb-4 sm:pb-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Full Name
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                {user?.name}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 py-4 sm:py-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
              <Mail className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Email Address
              </p>
              <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">
                {user?.email}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 pt-4 sm:col-span-2 sm:border-t sm:border-slate-100 sm:pt-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Security
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                JWT Authenticated Session
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Your readings are isolated and accessible only from your signed-in account.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
