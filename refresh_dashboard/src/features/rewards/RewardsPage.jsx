import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Plus, Search, X, Eye, Pencil, Trash2, Calendar, Users, Star } from 'lucide-react';
import { useRewards, useDeleteReward } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

export default function RewardsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteRewardData, setDeleteRewardData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useRewards({
    ...(debouncedSearch && { search: debouncedSearch }),
  });
  const { mutate: deleteReward, isPending: isDeleting } = useDeleteReward();

  const rewards = response?.data || [];

  const handleDeleteReward = () => {
    if (!deleteRewardData) return;
    deleteReward(deleteRewardData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteRewardData(null);
        }
      },
    });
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
      key: 'title',
      header: 'Reward Tier',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.icon_url ? (
              <img src={row.icon_url} alt={row.title} className="h-full w-full object-cover" />
            ) : (
              <Award className="h-5 w-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.title}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'referral_count',
      header: 'Referrals',
      className: 'w-28',
      render: (row) => (
        <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5 text-muted-foreground" />
          {row.referral_count ?? '—'}
        </p>
      ),
    },
    {
      key: 'reward_points',
      header: 'Points',
      className: 'w-28',
      render: (row) => (
        <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
          <Star className="h-3.5 w-3.5 text-amber-500" />
          {row.reward_points ?? '—'}
        </p>
      ),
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
      className: 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/rewards/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => navigate(`/rewards/${row.id}?mode=edit`)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeleteRewardData(row)}
            variant="destructive"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate]);

  // Only show full page error if there's an error and no data
  if (error && !rewards.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reward Tiers</h1>
          <p className="text-muted-foreground">
            Manage reward tiers and incentives
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search rewards..."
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
          {/* Add Button */}
          <Button onClick={() => navigate('/rewards/add')} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Add Reward
          </Button>
        </div>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !rewards.length ? (
        /* Empty State */
        <EmptyState
          icon={<Award className="h-12 w-12" />}
          message={debouncedSearch ? `No rewards found for "${debouncedSearch}"` : "No reward tiers found"}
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
              data={rewards}
              keyField="id"
              onRowClick={(row) => navigate(`/rewards/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{rewards.length}</span> reward tiers
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteRewardData}
        onClose={() => setDeleteRewardData(null)}
        onConfirm={handleDeleteReward}
        title="Delete Reward Tier"
        message="Are you sure you want to delete this reward tier?"
        itemName={deleteRewardData?.title}
        isLoading={isDeleting}
      />
    </div>
  );
}
