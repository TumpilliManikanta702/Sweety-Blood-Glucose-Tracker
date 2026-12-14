import { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Calendar,
  CalendarCheck,
  CalendarRange,
  History,
  ListChecks,
  TrendingUp,
  FileBarChart2,
} from 'lucide-react';
import * as reportService from '../services/reportService';
import {
  getTodayDate,
  formatDisplayDate,
  getGlucoseStatus,
} from '../utils/constants';

function ReportCard({ title, subtitle, icon: Icon, report, loading }) {
  const isEmpty = !report || report.totalReadings === 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all duration-200 hover:border-slate-300 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <p className="text-xs font-medium text-slate-500">{subtitle}</p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 text-teal-700">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      {loading ? (
        <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
      ) : isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
          <FileBarChart2 className="mb-2 h-6 w-6 text-slate-300" />
          <p className="text-sm font-medium text-slate-600">
            No readings recorded for this period.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Highest</p>
            <p className="mt-1 text-xl font-bold text-rose-600">
              {report.highest}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dl</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Lowest</p>
            <p className="mt-1 text-xl font-bold text-teal-700">
              {report.lowest}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dl</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Average</p>
            <p className="mt-1 text-xl font-bold text-emerald-700">
              {report.average}{' '}
              <span className="text-xs font-normal text-slate-500">mg/dl</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Total Readings</p>
            <p className="mt-1 text-xl font-bold text-slate-900">
              {report.totalReadings}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function CustomChartTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const status = getGlucoseStatus(item.glucose);

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-md">
      <p className="text-xs font-semibold text-slate-800">
        {formatDisplayDate(item.date)}
      </p>
      <p className="text-xs text-slate-500">{item.slot}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <span className="text-sm font-bold text-teal-800">
          {item.glucose} mg/dl
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${status.color}`}
        >
          {status.label}
        </span>
      </div>
    </div>
  );
}

export default function Reports() {
  const [selectedDate, setSelectedDate] = useState(getTodayDate());
  const [daily, setDaily] = useState(null);
  const [mtd, setMtd] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dailyRes, mtdRes, monthlyRes] = await Promise.all([
        reportService.getDailyReport(selectedDate),
        reportService.getMonthToDateReport(selectedDate),
        reportService.getMonthlyReport(selectedDate),
      ]);
      setDaily(dailyRes.data);
      setMtd(mtdRes.data);
      setMonthly(monthlyRes.data);
    } catch {
      setError('Unable to load reports. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const SHORT_SLOTS = {
    'Morning (fasting)': 'Fasting',
    'After breakfast': 'Breakfast',
    'After lunch': 'Lunch',
    'After dinner': 'Dinner',
  };

  const chartData = (mtd?.readings || []).map((r) => ({
    label: `${r.reading_date.slice(5)} ${SHORT_SLOTS[r.time_slot] || r.time_slot}`,
    glucose: r.glucose_value,
    date: r.reading_date,
    slot: r.time_slot,
  }));

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Glucose Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Analyze daily, month-to-date, and previous-month glucose trends.
          </p>
        </div>

        <div className="relative self-start sm:self-auto">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-700" />
          <input
            id="report-date"
            name="report-date"
            type="date"
            aria-label="Report reference date"
            max={getTodayDate()}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-slate-700 shadow-2xs transition-colors hover:border-teal-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Three Report Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:gap-6">
        <ReportCard
          title="Daily Report"
          subtitle={formatDisplayDate(selectedDate)}
          icon={CalendarCheck}
          report={daily}
          loading={loading}
        />
        <ReportCard
          title="Month-to-Date Report"
          subtitle={
            mtd
              ? `${formatDisplayDate(mtd.startDate)} – ${formatDisplayDate(mtd.endDate)}`
              : 'Loading...'
          }
          icon={CalendarRange}
          report={mtd}
          loading={loading}
        />
        <ReportCard
          title="Previous Month Report"
          subtitle={
            monthly
              ? `${formatDisplayDate(monthly.startDate)} – ${formatDisplayDate(monthly.endDate)}`
              : 'Loading...'
          }
          icon={History}
          report={monthly}
          loading={loading}
        />
      </div>

      {/* Daily Reading Breakdown */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <ListChecks className="h-4 w-4" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Daily Reading Breakdown ({formatDisplayDate(selectedDate)})
          </h2>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading breakdown...</p>
        ) : !daily || daily.readings.length === 0 ? (
          <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <p className="text-sm font-medium text-slate-600">
              No readings recorded on this date.
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Select another date or add a reading from your Dashboard.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {daily.readings.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-teal-200"
              >
                <p className="text-xs font-medium text-slate-500">
                  {r.time_slot}
                </p>
                <p className="mt-1 text-xl font-bold text-slate-900">
                  {r.glucose_value}{' '}
                  <span className="text-xs font-normal text-slate-500">
                    mg/dl
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Month-to-Date Trend Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <TrendingUp className="h-4 w-4" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">
            Month-to-Date Glucose Trend
          </h2>
        </div>

        {loading ? (
          <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
        ) : chartData.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center">
            <TrendingUp className="mb-2 h-7 w-7 text-slate-300" />
            <p className="text-sm font-medium text-slate-600">
              No readings available to plot for this month-to-date period.
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Your glucose trend chart will appear automatically once readings are logged.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 10, right: 20, left: 10, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  width={78}
                  domain={[40, 'auto']}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  tickFormatter={(v) => `${v} mg/dl`}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="glucose"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0F766E', strokeWidth: 2, stroke: '#FFFFFF' }}
                  activeDot={{ r: 6, fill: '#0F766E', strokeWidth: 2, stroke: '#CCFBF1' }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
