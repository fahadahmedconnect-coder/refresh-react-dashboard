import { useState, useMemo } from 'react';
import { Gift, ChevronLeft, ChevronRight, Search, X, Clock, CheckCircle2, XCircle, Award, DollarSign, User } from 'lucide-react';
import { useRedeemRequests, useUpdateRedeemRequest } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Table, TableActions, TableActionButton, TableBadge, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  PENDING: 10,
  COMPLETED: 20,
  CANCELLED: 30,
};

// Status tabs
const STATUS_TABS = [
  { label: 'All', value: null },
  { label: 'Pending', value: STATUS.PENDING, icon: Clock, color: 'warning' },
  { label: 'Completed', value: STATUS.COMPLETED, icon: CheckCircle2, color: 'success' },
  { label: 'Cancelled', value: STATUS.CANCELLED, icon: XCircle, color: 'destructive' },
];

// Get status info
const getStatusInfo = (status) => {
  switch (status) {
    case STATUS.PENDING:
      return { label: 'Pending', variant: 'warning', icon: Clock };
    case STATUS.COMPLETED:
      return { label: 'Completed', variant: 'success', icon: CheckCircle2 };
    case STATUS.CANCELLED:
      return { label: 'Cancelled', variant: 'destructive', icon: XCircle };
    default:
      return { label: 'Unknown', variant: 'secondary', icon: Clock };
  }
};

export default function RedeemRequestsPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  const { data: response, isLoading, isFetching, error } = useRedeemRequests({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter && { status: statusFilter }),
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
  });
  const { mutate: updateRequest, isPending: isUpdating } = useUpdateRedeemRequest();

  const requests = response?.data || [];
  const pagination = response?.links || {};

  const handleStatusUpdate = (id, newStatus) => {
    updateRequest({ id, status: newStatus });
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < pagination.total) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Format currency
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value || 0);
  };

  // Get user display name
  const getUserName = (user) => {
    if (user?.firstname && user?.lastname) {
      return `${user.firstname} ${user.lastname}`;
    }
    return user?.email || 'Unknown User';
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
          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.user?.image_url ? (
              <img src={row.user.image_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-sm font-semibold text-primary">
                {getUserName(row.user).charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{getUserName(row.user)}</p>
            <p className="text-xs text-muted-foreground truncate">{row.user?.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'points',
      header: 'Points',
      className: 'w-28',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Award className="h-4 w-4 text-amber-500" />
          <span className="font-semibold text-foreground">{row.points?.toLocaleString()}</span>
        </div>
      ),
    },
    {
      key: 'conversion_rate',
      header: 'Rate',
      className: 'w-24',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{row.conversion_rate}x</span>
      ),
    },
    {
      key: 'value',
      header: 'Value',
      className: 'w-28',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <DollarSign className="h-4 w-4 text-green-500" />
          <span className="font-semibold text-foreground">{formatCurrency(row.value)}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-32',
      render: (row) => {
        const statusInfo = getStatusInfo(row.status);
        const Icon = statusInfo.icon;
        return (
          <TableBadge variant={statusInfo.variant}>
            <span className="flex items-center gap-1">
              <Icon className="h-3 w-3" />
              {statusInfo.label}
            </span>
          </TableBadge>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Requested',
      className: 'w-44',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-52',
      render: (row) => {
        if (row.status !== STATUS.PENDING) {
          return <span className="text-xs text-muted-foreground">—</span>;
        }
        return (
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleStatusUpdate(row.id, STATUS.COMPLETED)}
              disabled={isUpdating}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-green-500 text-white text-xs font-medium hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Complete
            </button>
            <button
              onClick={() => handleStatusUpdate(row.id, STATUS.CANCELLED)}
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
  ], [isUpdating]);

  // Only show full page error if there's an error and no data
  if (error && !requests.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Redeem Requests</h1>
          <p className="text-muted-foreground">
            Manage point redemption requests from users
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Location Filter */}
          <MultiLocationFilter
            selectedLocations={selectedLocations}
            onChange={(locations) => {
              setSelectedLocations(locations);
              setCurrentPage(1);
            }}
          />
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by user..."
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
          {/* Request Count */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Gift className="h-4 w-4" />
            <span>{pagination.total_records || requests.length} requests</span>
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
              onClick={() => handleStatusFilterChange(tab.value)}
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
      ) : !requests.length ? (
        /* Empty State */
        <EmptyState
          icon={<Gift className="h-12 w-12" />}
          message={
            statusFilter
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} requests found`
              : debouncedSearch
              ? `No requests found for "${debouncedSearch}"`
              : 'No redeem requests found'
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
              data={requests}
              keyField="id"
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{requests.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || requests.length}</span> requests
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: Math.min(pagination.total || 1, 5) }, (_, i) => {
                let pageNum;
                const totalPages = pagination.total || 1;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (currentPage <= 3) {
                  pageNum = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`h-9 w-9 rounded-lg text-sm font-medium transition-all ${
                      currentPage === pageNum
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={handleNextPage}
                disabled={currentPage >= (pagination.total || 1)}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
