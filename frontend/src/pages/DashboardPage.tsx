import { useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { fetchDashboard, setFilters, setPreset } from '@/features/analytics/analyticsSlice';

const PRESETS = [
  { key: 'this_month', label: 'This month' },
  { key: 'last_month', label: 'Last month' },
  { key: 'last_3_months', label: '3 months' },
  { key: 'this_year', label: 'This year' },
] as const;

const fmt = (val: string | number) =>
  parseFloat(String(val)).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });

const fmtFull = (val: string) =>
  parseFloat(val).toLocaleString('en-US', { minimumFractionDigits: 2 });

function SummaryCard({
  label, value, color, prefix = '$',
}: {
  label: string; value: string; color?: string; prefix?: string;
}) {
  return (
    <div className="summary-card">
      <span className="summary-card-label">{label}</span>
      <span className="summary-card-value" style={{ color }}>
        {prefix}{fmtFull(value)}
      </span>
    </div>
  );
}

export default function DashboardPage() {
  const dispatch = useAppDispatch();
  const { filters, summary, byCategory, monthly, netWorth, isLoading, error } =
    useAppSelector((s) => s.analytics);

  useEffect(() => {
    dispatch(fetchDashboard(filters));
  }, [dispatch, filters]);

  const netColor =
    summary && parseFloat(summary.net) >= 0 ? 'var(--success)' : 'var(--danger)';

  return (
    <div className="page dashboard-page">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Your financial overview</p>
        </div>
      </div>

      {/* Period filters */}
      <div className="dashboard-filters">
        <div className="preset-tabs">
          {PRESETS.map(({ key, label }) => (
            <button
              key={key}
              className="type-tab"
              onClick={() => dispatch(setPreset(key))}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="date-range">
          <input
            type="date"
            value={filters.date_from}
            onChange={(e) => dispatch(setFilters({ date_from: e.target.value }))}
          />
          <span style={{ color: 'var(--text-muted)' }}>→</span>
          <input
            type="date"
            value={filters.date_to}
            onChange={(e) => dispatch(setFilters({ date_to: e.target.value }))}
          />
        </div>
      </div>

      {error && <div className="auth-error">{error}</div>}
      {isLoading && <div className="loading">Loading dashboard...</div>}

      {summary && !isLoading && (
        <>
          {/* Summary cards */}
          <div className="summary-cards-row">
            <SummaryCard label="Total Balance" value={summary.total_balance} color="var(--accent)" />
            <SummaryCard label="Income" value={summary.income} color="var(--success)" />
            <SummaryCard label="Expense" value={summary.expense} color="var(--danger)" />
            <SummaryCard label="Net" value={summary.net} color={netColor} />
          </div>

          {/* Charts row */}
          <div className="charts-row">
            {/* Pie chart — expenses by category */}
            <div className="chart-card">
              <h3 className="chart-title">Expenses by Category</h3>
              {byCategory.length === 0 ? (
                <div className="chart-empty">No expense data for this period</div>
              ) : (
                <div className="pie-wrapper">
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={byCategory}
                        dataKey="amount"
                        nameKey="category_name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={2}
                      >
                        {byCategory.map((entry) => (
                          <Cell
                            key={entry.category_id}
                            fill={entry.category_color || '#6366f1'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => [`$${fmt(val as string | number)}`, '']}
                        contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pie-legend">
                    {byCategory.slice(0, 6).map((c) => (
                      <div key={c.category_id} className="pie-legend-item">
                        <span className="pie-dot" style={{ background: c.category_color }} />
                        <span className="pie-label">{c.category_icon} {c.category_name}</span>
                        <span className="pie-pct">{c.percentage}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bar chart — monthly dynamics */}
            <div className="chart-card">
              <h3 className="chart-title">Income vs Expense</h3>
              {monthly.length === 0 ? (
                <div className="chart-empty">No data for this period</div>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthly} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={fmt} />
                    <Tooltip
                      formatter={(val) => [`$${fmt(val as string | number)}`, '']}
                      contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-muted)' }} />
                    <Bar dataKey="income" name="Income" fill="#22c55e" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Net worth chart */}
          <div className="chart-card chart-card-full">
            <h3 className="chart-title">Net Worth Over Time</h3>
            {netWorth.length === 0 ? (
              <div className="chart-empty">No data yet — add transactions to see your net worth grow</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={netWorth} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickFormatter={fmt} />
                  <Tooltip
                    formatter={(val) => [`$${fmt(val as string | number)}`, 'Balance']}
                    contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="balance"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#6366f1' }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </>
      )}
    </div>
  );
}
