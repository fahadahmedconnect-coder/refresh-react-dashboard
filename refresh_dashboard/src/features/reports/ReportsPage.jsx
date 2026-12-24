import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Download,
  ShoppingCart,
  CheckCircle,
  XCircle,
  Pill,
  UserPlus,
  Gift,
  MessageSquare,
  Users,
  LogIn,
  User,
  MapPin,
  Filter,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { useActivitySummary, useActivitiesList, useActivityTypes } from './hooks';
import { reportsApi } from './services';
import { MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Activity type display config
const ACTIVITY_TYPE_CONFIG = {
  ORDER_PLACED: { label: 'Order Placed', icon: ShoppingCart, color: 'blue' },
  ORDER_PAID: { label: 'Order Paid', icon: CheckCircle, color: 'green' },
  ORDER_APPROVED: { label: 'Order Approved', icon: CheckCircle, color: 'emerald' },
  ORDER_CANCELLED: { label: 'Order Cancelled', icon: XCircle, color: 'red' },
  MED_PROGRAM_REQUESTED: { label: 'Med Program Request', icon: Pill, color: 'purple' },
  MED_PROGRAM_ACCEPTED: { label: 'Med Program Accepted', icon: CheckCircle, color: 'green' },
  MED_PROGRAM_REJECTED: { label: 'Med Program Rejected', icon: XCircle, color: 'red' },
  REFERRAL_SUBMITTED: { label: 'Referral Submitted', icon: UserPlus, color: 'cyan' },
  REFERRAL_FORM_FILLED: { label: 'Referral Form Filled', icon: UserPlus, color: 'teal' },
  REFERRAL_BOOKING_CONFIRMED: { label: 'Referral Booking', icon: Calendar, color: 'indigo' },
  REFERRAL_REWARDS_EARNED: { label: 'Referral Reward', icon: Gift, color: 'amber' },
  REDEEM_REQUESTED: { label: 'Redeem Requested', icon: Gift, color: 'orange' },
  REDEEM_COMPLETED: { label: 'Redeem Completed', icon: CheckCircle, color: 'green' },
  USER_REGISTERED: { label: 'User Registered', icon: Users, color: 'violet' },
  USER_LOGIN: { label: 'User Login', icon: LogIn, color: 'slate' },
  SUPPORT_QUERY_SUBMITTED: { label: 'Support Query', icon: MessageSquare, color: 'pink' },
};

const getActivityConfig = (type) => {
  return ACTIVITY_TYPE_CONFIG[type] || { label: type, icon: BarChart3, color: 'gray' };
};

// Reference type to route mapping
// hasDetail: true means it has a detail page (/path/:id), false means list only
const REFERENCE_TYPE_ROUTES = {
  orders: { path: '/orders', hasDetail: true },
  user_medication_program_details: { path: '/medication-program', hasDetail: true },
  redeem_requests: { path: '/redeem-requests', hasDetail: false },
  referrals: { path: '/referrals', hasDetail: false },
  support_queries: { path: '/support', hasDetail: true },
  users: { path: '/patients', hasDetail: true },
  transactions: { path: '/transactions', hasDetail: false },
};

// Get route for a reference (detail page if exists, otherwise list page)
const getDetailRoute = (referenceType, referenceId) => {
  const config = REFERENCE_TYPE_ROUTES[referenceType];
  if (!config) return null;

  // If has detail page and reference_id exists, go to detail
  if (config.hasDetail && referenceId) {
    return `${config.path}/${referenceId}`;
  }

  // Otherwise go to list page
  return config.path;
};

// Summary card component
function SummaryCard({ label, value, icon: Icon, color = 'primary' }) {
  const colorClasses = {
    primary: 'bg-primary/10 text-primary',
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    amber: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  };

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-xl ${colorClasses[color] || colorClasses.primary}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const navigate = useNavigate();

  // Filter state
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [selectedActivityType, setSelectedActivityType] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  // Build params
  const filterParams = {
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
    ...(startDate && { startDate }),
    ...(endDate && { endDate }),
  };

  const listParams = {
    ...filterParams,
    ...(selectedActivityType && { activityType: selectedActivityType }),
    page,
    limit: 10,
  };

  // Queries
  const { data: summaryResponse, isLoading: summaryLoading, error: summaryError } = useActivitySummary(filterParams);
  const { data: listResponse, isLoading: listLoading, isFetching: listFetching } = useActivitiesList(listParams);
  const { data: activityTypesResponse } = useActivityTypes();

  const summary = summaryResponse?.data?.summary || {};
  const activities = listResponse?.data || [];
  const pagination = listResponse?.links || {};
  const activityTypes = activityTypesResponse?.data || {};

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Handle export
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await reportsApi.exportActivities({
        ...filterParams,
        ...(selectedActivityType && { activityType: selectedActivityType }),
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `activities-report-${startDate}-to-${endDate}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  // Reset page when filters change
  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  // Handle user click
  const handleUserClick = (e, userId) => {
    e.stopPropagation();
    if (userId) {
      navigate(`/patients/${userId}`);
    }
  };

  // Handle activity click
  const handleActivityClick = (e, row) => {
    e.stopPropagation();
    const route = getDetailRoute(row.reference_type, row.reference_id);
    if (route) {
      navigate(route);
    }
  };

  // Memoize columns
  const columns = useMemo(() => [
    {
      key: 'index',
      header: '#',
      className: 'w-16',
      render: (row, index, globalIndex) => (
        <span className="text-muted-foreground font-mono text-xs">{globalIndex}</span>
      ),
    },
    {
      key: 'user',
      header: 'User',
      render: (row) => (
        <button
          onClick={(e) => handleUserClick(e, row.user?.id)}
          className="flex items-center gap-3 text-left group"
        >
          <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground text-sm truncate group-hover:text-primary transition-colors">
              {row.user?.firstname} {row.user?.lastname}
            </p>
            <p className="text-xs text-muted-foreground truncate">{row.user?.email}</p>
          </div>
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>
      ),
    },
    {
      key: 'activity_type',
      header: 'Activity',
      render: (row) => {
        const config = getActivityConfig(row.activity_type);
        const Icon = config.icon;
        const hasLink = getDetailRoute(row.reference_type, row.reference_id);

        if (hasLink) {
          return (
            <button
              onClick={(e) => handleActivityClick(e, row)}
              className="flex items-center gap-2 group"
            >
              <Icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
              <span className="text-sm group-hover:text-primary transition-colors">{config.label}</span>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{config.label}</span>
          </div>
        );
      },
    },
    {
      key: 'location',
      header: 'Location',
      render: (row) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          {row.location?.name || '—'}
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (row) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          {formatDate(row.createdAt)}
        </div>
      ),
    },
  ], [navigate]);

  if (summaryError) {
    return <ErrorMessage message={summaryError.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Activity Reports</h1>
          <p className="text-muted-foreground">View activity summary and detailed reports</p>
        </div>
        <button
          onClick={handleExport}
          disabled={isExporting}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-primary-foreground font-medium text-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {isExporting ? (
            <LoadingSpinner size="sm" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Filter className="h-4 w-4" />
            <span>Filters:</span>
          </div>

          {/* Date Range */}
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleFilterChange(setStartDate)(e.target.value)}
              className="h-10 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            <span className="text-muted-foreground">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleFilterChange(setEndDate)(e.target.value)}
              className="h-10 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Location Filter */}
          <MultiLocationFilter
            selectedLocations={selectedLocations}
            onChange={handleFilterChange(setSelectedLocations)}
          />

          {/* Activity Type Filter */}
          <select
            value={selectedActivityType}
            onChange={(e) => handleFilterChange(setSelectedActivityType)(e.target.value)}
            className="h-10 px-3 pr-8 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="">All Activities</option>
            {Object.entries(activityTypes).map(([key, value]) => (
              <option key={key} value={key}>
                {getActivityConfig(key).label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      {summaryLoading ? (
        <div className="flex h-32 items-center justify-center">
          <LoadingSpinner size="md" />
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          <SummaryCard
            label="Total Orders"
            value={summary.total_orders || 0}
            icon={ShoppingCart}
            color="blue"
          />
          <SummaryCard
            label="Orders Paid"
            value={summary.orders_paid || 0}
            icon={CheckCircle}
            color="green"
          />
          <SummaryCard
            label="Med Program Requests"
            value={summary.med_program_requests || 0}
            icon={Pill}
            color="purple"
          />
          <SummaryCard
            label="Referrals Submitted"
            value={summary.referrals_submitted || 0}
            icon={UserPlus}
            color="primary"
          />
          <SummaryCard
            label="New Users"
            value={summary.new_users || 0}
            icon={Users}
            color="amber"
          />
          <SummaryCard
            label="Orders Approved"
            value={summary.orders_approved || 0}
            icon={CheckCircle}
            color="green"
          />
          <SummaryCard
            label="Orders Cancelled"
            value={summary.orders_cancelled || 0}
            icon={XCircle}
            color="primary"
          />
          <SummaryCard
            label="Med Program Accepted"
            value={summary.med_program_accepted || 0}
            icon={CheckCircle}
            color="green"
          />
          <SummaryCard
            label="Redeem Requests"
            value={summary.redeem_requests || 0}
            icon={Gift}
            color="amber"
          />
          <SummaryCard
            label="Support Queries"
            value={summary.support_queries || 0}
            icon={MessageSquare}
            color="purple"
          />
        </div>
      )}

      {/* Activities List */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="font-semibold text-foreground">Activity Log</h2>
        </div>

        {listLoading ? (
          <div className="flex h-64 items-center justify-center">
            <LoadingSpinner size="md" />
          </div>
        ) : activities.length === 0 ? (
          <div className="py-16">
            <EmptyState
              icon={<BarChart3 className="h-12 w-12" />}
              message="No activities found for the selected filters"
            />
          </div>
        ) : (
          <>
            <div className="relative overflow-x-auto">
              {listFetching && (
                <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
                  <LoadingSpinner size="md" />
                </div>
              )}
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider ${col.className || ''}`}
                      >
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activities.map((activity) => (
                    <tr key={activity.id} className="hover:bg-muted/30 transition-colors">
                      {columns.map((col) => (
                        <td key={col.key} className={`px-4 py-3 ${col.className || ''}`}>
                          {col.render(activity)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-4 py-3 border-t border-border flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-medium text-foreground">{activities.length}</span> of{' '}
                <span className="font-medium text-foreground">{pagination.total_records || 0}</span> activities
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm text-muted-foreground">
                  Page {pagination.current || page} of {pagination.total || 1}
                </span>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= (pagination.total || 1)}
                  className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
