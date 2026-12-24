import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Plus, Search, X, Eye, Pencil, Trash2, Calendar, QrCode, Award, CreditCard } from 'lucide-react';
import { useLocations, useDeleteLocation } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

export default function LocationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteLocationData, setDeleteLocationData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useLocations({
    ...(debouncedSearch && { search: debouncedSearch }),
  });
  const { mutate: deleteLocation, isPending: isDeleting } = useDeleteLocation();

  const locations = response?.data || [];

  const handleDeleteLocation = () => {
    if (!deleteLocationData) return;
    deleteLocation(deleteLocationData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteLocationData(null);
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

  // Truncate text
  const truncateText = (text, maxLength = 40) => {
    if (!text) return '—';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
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
      key: 'name',
      header: 'Location',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <MapPin className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.name}</p>
            <p className="text-xs text-muted-foreground truncate max-w-xs">{truncateText(row.address, 50)}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'scan_points',
      header: 'Scan Points',
      className: 'w-32',
      render: (row) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
          <Award className="h-3 w-3" />
          {row.scan_points} pts
        </span>
      ),
    },
    {
      key: 'scan_qr_value',
      header: 'QR Code',
      className: 'w-40',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <QrCode className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground font-mono truncate max-w-24">
            {row.scan_qr_value?.substring(0, 8)}...
          </span>
        </div>
      ),
    },
    {
      key: 'payrix_enabled',
      header: 'Payrix',
      className: 'w-28',
      render: (row) => (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
          row.payrix_enabled
            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-gray-100 text-gray-500 dark:bg-gray-900/30 dark:text-gray-400'
        }`}>
          <CreditCard className="h-3 w-3" />
          {row.payrix_enabled ? 'Active' : 'Off'}
        </span>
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
            onClick={() => navigate(`/locations/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => navigate(`/locations/${row.id}?mode=edit`)}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteLocationData(row)}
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
  if (error && !locations.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Locations</h1>
          <p className="text-muted-foreground">
            Manage clinic locations and QR scan points
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search locations..."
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
            <Button onClick={() => navigate('/locations/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Location
            </Button>
          )}
        </div>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !locations.length ? (
        /* Empty State */
        <EmptyState
          icon={<MapPin className="h-12 w-12" />}
          message={debouncedSearch ? `No locations found for "${debouncedSearch}"` : "No locations found"}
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
              data={locations}
              keyField="id"
              onRowClick={(row) => navigate(`/locations/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{locations.length}</span> locations
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteLocationData}
        onClose={() => setDeleteLocationData(null)}
        onConfirm={handleDeleteLocation}
        title="Delete Location"
        message="Are you sure you want to delete this location?"
        itemName={deleteLocationData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}
