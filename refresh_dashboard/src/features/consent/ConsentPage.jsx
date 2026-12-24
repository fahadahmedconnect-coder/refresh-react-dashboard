import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ClipboardCheck, Search, X, Eye, Calendar, User, Mail, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useConsentSubmissions, useApproveSubmission, useRejectSubmission } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Table, TableActions, TableActionButton, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  PENDING: 10,
  APPROVED: 20,
  REJECTED: 30,
};

// Status tabs
const STATUS_TABS = [
  { label: 'All', value: null },
  { label: 'Pending', value: STATUS.PENDING, icon: Clock },
  { label: 'Approved', value: STATUS.APPROVED, icon: CheckCircle },
  { label: 'Rejected', value: STATUS.REJECTED, icon: XCircle },
];

const getStatusConfig = (status) => {
  switch (status) {
    case STATUS.APPROVED:
      return {
        label: 'Approved',
        className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
        icon: CheckCircle,
      };
    case STATUS.REJECTED:
      return {
        label: 'Rejected',
        className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
        icon: XCircle,
      };
    case STATUS.PENDING:
    default:
      return {
        label: 'Pending',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        icon: Clock,
      };
  }
};

export default function ConsentPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [statusFilter, setStatusFilter] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useConsentSubmissions({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
    ...(statusFilter && { status: statusFilter }),
  });

  const { mutate: approveSubmission, isPending: isApproving } = useApproveSubmission();
  const { mutate: rejectSubmission, isPending: isRejecting } = useRejectSubmission();

  const isUpdating = isApproving || isRejecting;
  const submissions = response?.data || [];

  const handleApprove = (id) => {
    approveSubmission(id);
  };

  const handleReject = (id) => {
    rejectSubmission(id);
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Get user display name
  const getUserName = (user) => {
    if (!user) return '—';
    if (user.name) return user.name;
    if (user.firstname || user.lastname) {
      return `${user.firstname || ''} ${user.lastname || ''}`.trim();
    }
    return user.email?.split('@')[0] || '—';
  };

  // Memoize columns to prevent unnecessary re-renders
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
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.user?.image_url ? (
              <img src={row.user.image_url} alt={getUserName(row.user)} className="h-full w-full object-cover" />
            ) : (
              <User className="h-5 w-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{getUserName(row.user)}</p>
            <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
              <Mail className="h-3 w-3" />
              {row.user?.email || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'questions',
      header: 'Questions',
      className: 'w-28',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
          {row.questionnaire_details?.length || 0} items
        </span>
      ),
    },
    {
      key: 'submission_date',
      header: 'Submission Date',
      className: 'w-40',
      render: (row) => (
        <p className="text-sm text-foreground flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          {formatDate(row.submission_date)}
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-32',
      render: (row) => {
        const config = getStatusConfig(row.status);
        const Icon = config.icon;
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.className}`}>
            <Icon className="h-3 w-3" />
            {config.label}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Created',
      className: 'w-36',
      render: (row) => (
        <p className="text-sm text-foreground flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          {formatDate(row.createdAt)}
        </p>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: isViewOnly ? 'w-16' : 'w-56',
      render: (row) => {
        // View-only or non-pending: show only view button
        if (isViewOnly || row.status !== STATUS.PENDING) {
          return (
            <TableActions>
              <TableActionButton
                onClick={() => navigate(`/consent/${row.id}`)}
                title="View Details"
              >
                <Eye className="h-4 w-4" />
              </TableActionButton>
            </TableActions>
          );
        }
        // Admin with pending status: show approve/reject buttons
        return (
          <div className="flex items-center gap-2">
            <TableActionButton
              onClick={() => navigate(`/consent/${row.id}`)}
              title="View Details"
            >
              <Eye className="h-4 w-4" />
            </TableActionButton>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleApprove(row.id);
              }}
              disabled={isUpdating}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-green-500 text-white text-xs font-medium hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle className="h-3.5 w-3.5" />
              Approve
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleReject(row.id);
              }}
              disabled={isUpdating}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-destructive text-white text-xs font-medium hover:bg-destructive/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </button>
          </div>
        );
      },
    },
  ], [navigate, isUpdating, isViewOnly]);

  // Only show full page error if there's an error and no data
  if (error && !submissions.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Consent Submissions</h1>
          <p className="text-muted-foreground">
            View patient consent and questionnaire submissions
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Location Filter */}
          <MultiLocationFilter
            selectedLocations={selectedLocations}
            onChange={setSelectedLocations}
          />
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search submissions..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full sm:w-64 h-10 pl-10 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            {searchQuery && (
              <button
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-4">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.label}
              onClick={() => setStatusFilter(tab.value)}
              className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {Icon && <Icon className="h-4 w-4" />}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !submissions.length ? (
        /* Empty State */
        <EmptyState
          icon={<ClipboardCheck className="h-12 w-12" />}
          message={
            statusFilter
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} submissions found`
              : debouncedSearch
              ? `No submissions found for "${debouncedSearch}"`
              : 'No consent submissions found'
          }
        />
      ) : (
        <>
          {/* Table with loading overlay for refetch */}
          <div className="relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-xl">
                <LoadingSpinner size="md" />
              </div>
            )}
            <Table
              columns={columns}
              data={submissions}
              keyField="id"
              onRowClick={(row) => navigate(`/consent/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{submissions.length}</span> submissions
            </p>
          </div>
        </>
      )}
    </div>
  );
}
