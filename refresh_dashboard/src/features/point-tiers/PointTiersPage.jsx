import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, Plus, Search, X, Eye, Pencil, Trash2, Calendar, TrendingUp } from 'lucide-react';
import { usePointTiers, useDeletePointTier } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

export default function PointTiersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteData, setDeleteData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = usePointTiers({
    ...(debouncedSearch && { search: debouncedSearch }),
  });
  const { mutate: deletePointTier, isPending: isDeleting } = useDeletePointTier();

  const pointTiers = response?.data || [];

  const handleDelete = () => {
    if (!deleteData) return;
    deletePointTier(deleteData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteData(null);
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

  // Format points
  const formatPoints = (points) => {
    if (points === null || points === undefined) return '—';
    return points.toLocaleString();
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
      key: 'title',
      header: 'Point Tier',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.icon_url ? (
              <img src={row.icon_url} alt={row.title} className="h-full w-full object-cover" />
            ) : (
              <Trophy className="h-5 w-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.title}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'minimum_points',
      header: 'Min Points',
      className: 'w-32',
      render: (row) => (
        <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-green-500" />
          {formatPoints(row.minimum_points)}
        </p>
      ),
    },
    {
      key: 'maximum_points',
      header: 'Max Points',
      className: 'w-32',
      render: (row) => (
        <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-amber-500" />
          {formatPoints(row.maximum_points)}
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
      className: isViewOnly ? 'w-16' : 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/point-tiers/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => navigate(`/point-tiers/${row.id}?mode=edit`)}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteData(row)}
                variant="destructive"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </TableActionButton>
            </>
          )}
        </TableActions>
      ),
    },
  ], [navigate, isViewOnly]);

  // Only show full page error if there's an error and no data
  if (error && !pointTiers.length) {
    return <ErrorMessage message={error.message} />;
  }


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Point Tiers</h1>
          <p className="text-muted-foreground">
            Manage loyalty point tiers and rewards
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tiers..."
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
          {/* Add Button - Hidden for staff and providers */}
          {!isViewOnly && (
            <Button onClick={() => navigate('/point-tiers/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Tier
            </Button>
          )}
        </div>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !pointTiers.length ? (
        /* Empty State */
        <EmptyState
          icon={<Trophy className="h-12 w-12" />}
          message={debouncedSearch ? `No tiers found for "${debouncedSearch}"` : "No point tiers found"}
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
              data={pointTiers}
              keyField="id"
              onRowClick={(row) => navigate(`/point-tiers/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{pointTiers.length}</span> point tiers
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteData}
        onClose={() => setDeleteData(null)}
        onConfirm={handleDelete}
        title="Delete Point Tier"
        message="Are you sure you want to delete this point tier?"
        itemName={deleteData?.title}
        isLoading={isDeleting}
      />
    </div>
  );
}
