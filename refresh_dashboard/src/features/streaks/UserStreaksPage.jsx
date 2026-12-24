import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Search, X, ChevronDown, Filter, User, Calendar, Target, Trophy, CheckCircle, Clock, XCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useUserStreaks, useStreaks } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Table, TableBadge } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status options
const STATUS_OPTIONS = [
  { value: null, label: 'All Statuses', icon: Filter },
  { value: 'in_progress', label: 'In Progress', icon: Clock, color: 'warning' },
  { value: 'completed', label: 'Completed', icon: CheckCircle, color: 'success' },
  { value: 'expired', label: 'Expired', icon: XCircle, color: 'destructive' },
];

export default function UserStreaksPage() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedStreakId, setSelectedStreakId] = useState(null);
  const [streakDropdownOpen, setStreakDropdownOpen] = useState(false);
  const [streakSearch, setStreakSearch] = useState('');
  const streakDropdownRef = useRef(null);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  // Fetch user streaks
  const { data: response, isLoading, isFetching, error } = useUserStreaks({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedStatus && { status: selectedStatus }),
    ...(selectedStreakId && { streak_id: selectedStreakId }),
  });

  // Fetch streaks for filter dropdown
  const { data: streaksResponse } = useStreaks();
  const streaks = streaksResponse?.data || [];

  const userStreaks = response?.data || [];
  const pagination = response?.links || {};

  // Selected streak for filter display
  const selectedStreak = selectedStreakId
    ? streaks.find(s => s.id === selectedStreakId)
    : null;

  // Filter streaks for dropdown search
  const filteredStreaks = useMemo(() => {
    return streaks
      .filter(s => {
        if (!streakSearch.trim()) return true;
        return s.name.toLowerCase().includes(streakSearch.toLowerCase());
      })
      .slice(0, 8);
  }, [streaks, streakSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (streakDropdownRef.current && !streakDropdownRef.current.contains(e.target)) {
        setStreakDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleStreakSelect = (streakId) => {
    setSelectedStreakId(streakId);
    setStreakDropdownOpen(false);
    setStreakSearch('');
    setCurrentPage(1);
  };

  const handleStatusChange = (status) => {
    setSelectedStatus(status);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSelectedStatus(null);
    setSelectedStreakId(null);
    setCurrentPage(1);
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

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Get status badge variant
  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed':
        return { variant: 'success', label: 'Completed', icon: CheckCircle };
      case 'in_progress':
        return { variant: 'warning', label: 'In Progress', icon: Clock };
      case 'expired':
        return { variant: 'destructive', label: 'Expired', icon: XCircle };
      default:
        return { variant: 'secondary', label: status, icon: null };
    }
  };

  // Calculate progress percentage
  const calculateProgress = (current, target) => {
    if (!target || target === 0) return 0;
    return Math.min(Math.round((current / target) * 100), 100);
  };

  // Table columns
  const columns = useMemo(() => [
    {
      key: 'user',
      header: 'User',
      className: 'min-w-[200px]',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.user?.image_url ? (
              <img src={row.user.image_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <User className="h-5 w-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">
              {row.user?.firstname || row.user?.name || 'Unknown'} {row.user?.lastname || ''}
            </p>
            <p className="text-xs text-muted-foreground truncate">{row.user?.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'streak',
      header: 'Streak',
      className: 'min-w-[180px]',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
            <Flame className="h-4 w-4 text-amber-600" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{row.streak?.name || '—'}</p>
            {row.streak?.reward_points && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Trophy className="h-3 w-3" />
                {row.streak.reward_points} pts
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'progress',
      header: 'Progress',
      className: 'w-48',
      render: (row) => {
        const current = row.current_count || 0;
        const target = row.streak?.target_count || 0;
        const progress = calculateProgress(current, target);
        return (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{current} / {target}</span>
              <span className="text-muted-foreground">{progress}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  progress >= 100 ? 'bg-green-500' : 'bg-primary'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-32',
      render: (row) => {
        const { variant, label, icon: Icon } = getStatusBadge(row.status);
        return (
          <TableBadge variant={variant}>
            <span className="flex items-center gap-1">
              {Icon && <Icon className="h-3 w-3" />}
              {label}
            </span>
          </TableBadge>
        );
      },
    },
    {
      key: 'started_at',
      header: 'Started',
      className: 'w-32',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.started_at)}</span>
      ),
    },
    {
      key: 'last_activity_at',
      header: 'Last Activity',
      className: 'w-32',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.last_activity_at)}</span>
      ),
    },
  ], []);

  const hasActiveFilters = selectedStatus || selectedStreakId;

  if (error && !userStreaks.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Streaks</h1>
          <p className="text-muted-foreground">
            Track user progress on streak challenges
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Status Filter */}
          <select
            value={selectedStatus || ''}
            onChange={(e) => handleStatusChange(e.target.value || null)}
            className="h-10 px-3 pr-8 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value || ''}>
                {option.label}
              </option>
            ))}
          </select>

          {/* Streak Filter Dropdown */}
          <div className="relative" ref={streakDropdownRef}>
            <button
              onClick={() => setStreakDropdownOpen(!streakDropdownOpen)}
              className={`w-full sm:w-48 h-10 px-3 rounded-xl border bg-background flex items-center justify-between gap-2 text-sm transition-all hover:border-primary ${
                selectedStreakId ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {selectedStreak ? (
                  <>
                    <Flame className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="truncate text-foreground">{selectedStreak.name}</span>
                  </>
                ) : (
                  <>
                    <Target className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">All Streaks</span>
                  </>
                )}
              </div>
              <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${streakDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {streakDropdownOpen && (
              <div className="absolute z-20 w-full sm:w-64 mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden">
                {/* Search */}
                <div className="p-2 border-b border-border">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={streakSearch}
                      onChange={(e) => setStreakSearch(e.target.value)}
                      placeholder="Search streaks..."
                      className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
                {/* All Streaks Option */}
                <button
                  onClick={() => handleStreakSelect(null)}
                  className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-muted text-left transition-colors ${
                    !selectedStreakId ? 'bg-primary/5' : ''
                  }`}
                >
                  <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center">
                    <Target className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <span className="text-sm font-medium text-foreground">All Streaks</span>
                  {!selectedStreakId && (
                    <CheckCircle className="h-4 w-4 text-primary ml-auto" />
                  )}
                </button>
                {/* Streaks List */}
                <div className="max-h-[240px] overflow-y-auto border-t border-border">
                  {filteredStreaks.length > 0 ? (
                    filteredStreaks.map((streak) => (
                      <button
                        key={streak.id}
                        onClick={() => handleStreakSelect(streak.id)}
                        className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-muted text-left transition-colors ${
                          selectedStreakId === streak.id ? 'bg-primary/5' : ''
                        }`}
                      >
                        <div className="h-7 w-7 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                          <Flame className="h-4 w-4 text-amber-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{streak.name}</p>
                          {streak.target_count && (
                            <p className="text-xs text-muted-foreground">{streak.target_count} target</p>
                          )}
                        </div>
                        {selectedStreakId === streak.id && (
                          <CheckCircle className="h-4 w-4 text-primary shrink-0" />
                        )}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm text-muted-foreground">
                      No streaks found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full sm:w-56 h-10 pl-10 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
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

      {/* Stats & Active Filters */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Flame className="h-4 w-4" />
          <span>{pagination.total_records || userStreaks.length} user streaks</span>
          {selectedStreak && (
            <span className="text-foreground">
              for <span className="font-medium">{selectedStreak.name}</span>
            </span>
          )}
          {selectedStatus && (
            <span className="text-foreground">
              with status <span className="font-medium">{selectedStatus.replace('_', ' ')}</span>
            </span>
          )}
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-3.5 w-3.5" />
            Clear filters
          </button>
        )}
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !userStreaks.length ? (
        <EmptyState
          icon={<Flame className="h-12 w-12" />}
          message={
            hasActiveFilters
              ? "No user streaks found with the selected filters"
              : debouncedSearch
                ? `No user streaks found for "${debouncedSearch}"`
                : "No user streaks found"
          }
        />
      ) : (
        <>
          {/* Table */}
          <div className="relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-xl">
                <LoadingSpinner size="md" />
              </div>
            )}
            <Table
              columns={columns}
              data={userStreaks}
              keyField="id"
              onRowClick={(row) => row.user?.id && navigate(`/patients/${row.user.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{userStreaks.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || userStreaks.length}</span> records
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
