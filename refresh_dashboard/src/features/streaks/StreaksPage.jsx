import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Plus, Search, X, Eye, Pencil, Trash2, CheckCircle, XCircle, Award, Target } from 'lucide-react';
import { useStreaks, useDeleteStreak } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Streak type colors
const STREAK_TYPE_COLORS = {
  visit: 'bg-blue-100 text-blue-700',
  referral: 'bg-purple-100 text-purple-700',
  purchase: 'bg-green-100 text-green-700',
};

export default function StreaksPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [deleteStreakData, setDeleteStreakData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useStreaks({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter !== null && { is_active: statusFilter }),
  });
  const { mutate: deleteStreak, isPending: isDeleting } = useDeleteStreak();

  const streaks = response?.data || [];

  const handleDeleteStreak = () => {
    if (!deleteStreakData) return;
    deleteStreak(deleteStreakData.id, {
      onSuccess: () => {
        setDeleteStreakData(null);
      },
    });
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  // Table columns configuration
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
      key: 'streak',
      header: 'Streak',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-orange-100 flex items-center justify-center shrink-0">
            {row.icon ? (
              <img src={row.icon} alt={row.name} className="h-6 w-6" />
            ) : (
              <Flame className="h-6 w-6 text-orange-500" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.name}</p>
            <p className="text-xs text-muted-foreground truncate">{row.description}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      className: 'w-32',
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          STREAK_TYPE_COLORS[row.streak_type] || 'bg-gray-100 text-gray-700'
        }`}>
          {row.streak_type_label || row.streak_type || 'Streak'}
        </span>
      ),
    },
    {
      key: 'target',
      header: 'Target',
      className: 'w-28',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Target className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">{row.target_label || `${row.target_count} ${row.target_unit}`}</span>
        </div>
      ),
    },
    {
      key: 'reward',
      header: 'Reward',
      className: 'w-28',
      render: (row) => (
        <span className="text-sm font-medium text-foreground">
          {row.reward_points?.toLocaleString() || 0} pts
        </span>
      ),
    },
    {
      key: 'badge',
      header: 'Badge',
      className: 'w-36',
      render: (row) => row.badge ? (
        <div className="flex items-center gap-2">
          <div
            className="h-6 w-6 rounded flex items-center justify-center"
            style={{ backgroundColor: `${row.badge.background_color || '#FFD700'}20` }}
          >
            {row.badge.icon ? (
              <img src={row.badge.icon} alt={row.badge.name} className="h-3.5 w-3.5" />
            ) : (
              <Award className="h-3.5 w-3.5 text-amber-500" />
            )}
          </div>
          <span className="text-sm text-foreground truncate">{row.badge.name}</span>
        </div>
      ) : (
        <span className="text-sm text-muted-foreground">No badge</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
          row.is_active
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-700'
        }`}>
          {row.is_active ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/streaks/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => navigate(`/streaks/${row.id}?mode=edit`)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeleteStreakData(row)}
            variant="destructive"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate]);

  if (error && !streaks.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Streaks</h1>
          <p className="text-muted-foreground">
            Manage streak challenges and rewards
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search streaks..."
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
          {/* Add Button */}
          <Button onClick={() => navigate('/streaks/add')} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Add Streak
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-4">
        <button
          onClick={() => setStatusFilter(null)}
          className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
            statusFilter === null
              ? 'bg-primary text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setStatusFilter(true)}
          className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
            statusFilter === true
              ? 'bg-primary text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <CheckCircle className="h-4 w-4" />
          Active
        </button>
        <button
          onClick={() => setStatusFilter(false)}
          className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
            statusFilter === false
              ? 'bg-primary text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <XCircle className="h-4 w-4" />
          Inactive
        </button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !streaks.length ? (
        <EmptyState
          icon={<Flame className="h-12 w-12" />}
          message={
            statusFilter !== null
              ? `No ${statusFilter ? 'active' : 'inactive'} streaks found`
              : debouncedSearch
              ? `No streaks found for "${debouncedSearch}"`
              : 'No streaks found'
          }
        />
      ) : (
        <>
          <div className="relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-xl">
                <LoadingSpinner size="md" />
              </div>
            )}
            <Table
              columns={columns}
              data={streaks}
              keyField="id"
              onRowClick={(row) => navigate(`/streaks/${row.id}`)}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{streaks.length}</span> streaks
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteStreakData}
        onClose={() => setDeleteStreakData(null)}
        onConfirm={handleDeleteStreak}
        title="Delete Streak"
        message="Are you sure you want to delete this streak challenge?"
        itemName={deleteStreakData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}
