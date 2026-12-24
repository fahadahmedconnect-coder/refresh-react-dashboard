import { useState, useMemo } from 'react';
import { UserPlus, ChevronLeft, ChevronRight, Search, X, Clock, CheckCircle2, Award, MapPin, Phone, Mail, Calendar } from 'lucide-react';
import { useReferrals, useConfirmBooking } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Table, TableActions, TableActionButton, TableBadge, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status constants (must match REFERRAL_STATUS in the backend's app/config/enum.js)
const STATUS = {
  FORM_SENT: 10,
  PENDING: 20, // backend: FORM_FILLED
  BOOKING_CONFIRMED: 30,
  REWARDS_EARNED: 40,
};

// Status tabs
const STATUS_TABS = [
  { label: 'All', value: null },
  { label: 'Pending', value: STATUS.PENDING, icon: Clock, color: 'warning' },
  { label: 'Confirmed', value: STATUS.BOOKING_CONFIRMED, icon: CheckCircle2, color: 'success' },
  { label: 'Rewards Earned', value: STATUS.REWARDS_EARNED, icon: Award, color: 'success' },
];

// Get status info
const getStatusInfo = (status) => {
  switch (status) {
    case STATUS.FORM_SENT:
      return { label: 'Form Sent', variant: 'warning', icon: Clock };
    case STATUS.PENDING:
      return { label: 'Pending', variant: 'warning', icon: Clock };
    case STATUS.BOOKING_CONFIRMED:
      return { label: 'Confirmed', variant: 'success', icon: CheckCircle2 };
    case STATUS.REWARDS_EARNED:
      return { label: 'Rewards Earned', variant: 'success', icon: Award };
    default:
      return { label: 'Unknown', variant: 'secondary', icon: Clock };
  }
};

export default function ReferralsPage() {
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [selectedLocations, setSelectedLocations] = useState([]);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  const { data: response, isLoading, isFetching, error } = useReferrals({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter && { status: statusFilter }),
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
  });
  const { mutate: confirmBooking, isPending: isConfirming } = useConfirmBooking();

  const referrals = response?.data || [];
  const pagination = response?.links || {};

  const handleConfirmBooking = (id) => {
    confirmBooking(id);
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
    });
  };

  // Get referred person name
  const getReferredName = (referral) => {
    if (referral.first_name && referral.last_name) {
      return `${referral.first_name} ${referral.last_name}`;
    }
    return referral.email || 'Unknown';
  };

  // Get referrer name
  const getReferrerName = (user) => {
    if (user?.firstname && user?.lastname) {
      return `${user.firstname} ${user.lastname}`;
    }
    return user?.email || 'Unknown';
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
      key: 'referred',
      header: 'Referred Person',
      render: (row) => (
        <div className="space-y-1">
          <p className="font-medium text-foreground">{getReferredName(row)}</p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Mail className="h-3 w-3" />
              {row.email}
            </span>
            {row.phone && (
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3" />
                {row.phone}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'referrer',
      header: 'Referred By',
      className: 'w-48',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.user?.image_url ? (
              <img src={row.user.image_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-xs font-semibold text-primary">
                {getReferrerName(row.user).charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{getReferrerName(row.user)}</p>
            <p className="text-xs text-muted-foreground font-mono">{row.referral_code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Location',
      className: 'w-36',
      render: (row) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          <span className="truncate">{row.location?.name || '—'}</span>
        </div>
      ),
    },
    {
      key: 'points',
      header: 'Points',
      className: 'w-24',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Award className="h-4 w-4 text-amber-500" />
          <span className="font-semibold text-foreground">{row.points_rewarded?.toLocaleString()}</span>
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
      header: 'Date',
      className: 'w-32',
      render: (row) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatDate(row.createdAt)}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-28',
      render: (row) => {
        // Confirming moves a referral to Rewards Earned (40); once it is 30 or 40
        // there is nothing left to confirm, so never show the button again.
        if (row.status === STATUS.REWARDS_EARNED) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-green-500/10 text-green-600 text-xs font-medium">
              <Award className="h-3.5 w-3.5" />
              Rewarded
            </span>
          );
        }
        if (row.status === STATUS.BOOKING_CONFIRMED) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-green-500/10 text-green-600 text-xs font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirmed
            </span>
          );
        }
        // A referral with no referrer has nobody to reward
        if (!row.referral_user_id) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted text-muted-foreground text-xs font-medium">
              No referrer
            </span>
          );
        }
        // View-only users can't confirm bookings
        if (isViewOnly) {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 text-xs font-medium">
              <Clock className="h-3.5 w-3.5" />
              Pending
            </span>
          );
        }
        return (
          <button
            onClick={() => handleConfirmBooking(row.id)}
            disabled={isConfirming}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Confirm
          </button>
        );
      },
    },
  ], [isConfirming, isViewOnly]);

  // Only show full page error if there's an error and no data
  if (error && !referrals.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Referrals</h1>
          <p className="text-muted-foreground">
            Track and manage user referrals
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
              placeholder="Search referrals..."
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
          {/* Referral Count */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserPlus className="h-4 w-4" />
            <span>{pagination.total_records || referrals.length} referrals</span>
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
      ) : !referrals.length ? (
        /* Empty State */
        <EmptyState
          icon={<UserPlus className="h-12 w-12" />}
          message={
            statusFilter
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} referrals found`
              : debouncedSearch
              ? `No referrals found for "${debouncedSearch}"`
              : 'No referrals found'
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
              data={referrals}
              keyField="id"
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{referrals.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || referrals.length}</span> referrals
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevPage}
                disabled={currentPage <= 1}
                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: Math.min(pagination.total || 1, 5) }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`h-9 w-9 rounded-lg text-sm font-medium transition-all ${
                    currentPage === page
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  {page}
                </button>
              ))}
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
