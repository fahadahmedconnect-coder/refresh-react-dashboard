import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Stethoscope, Plus, Search, X, Eye, Lock, ShieldCheck, ShieldX, Mail, Trash2, MapPin, BadgeCheck } from 'lucide-react';
import { useProviders, useBlockUser, useUnblockUser, useDeleteProvider } from './hooks';
import { ChangePasswordModal } from './components';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, BlockUnblockModal, DeleteConfirmModal, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

export default function ProvidersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [blockProviderData, setBlockProviderData] = useState(null);
  const [deleteProviderData, setDeleteProviderData] = useState(null);
  const [passwordProviderData, setPasswordProviderData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useProviders({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
  });
  const { mutate: blockUser, isPending: isBlocking } = useBlockUser();
  const { mutate: unblockUser, isPending: isUnblocking } = useUnblockUser();
  const { mutate: deleteProvider, isPending: isDeleting } = useDeleteProvider();

  const providers = response?.data || [];

  const handleBlockToggle = () => {
    if (!blockProviderData) return;

    const action = blockProviderData.is_blocked ? unblockUser : blockUser;
    action(blockProviderData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setBlockProviderData(null);
        }
      },
    });
  };

  const handleDeleteProvider = () => {
    if (!deleteProviderData) return;
    deleteProvider(deleteProviderData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteProviderData(null);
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

  // Get full name
  const getFullName = (provider) => {
    const firstName = provider.firstname || '';
    const lastName = provider.lastname || '';
    return `${firstName} ${lastName}`.trim() || '—';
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
      header: 'Provider',
      render: (row) => {
        const fullName = `${row.firstname || ''} ${row.lastname || ''}`.trim() || '—';
        return (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
              {row.image_url ? (
                <img src={row.image_url} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <Stethoscope className="h-5 w-5 text-primary" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-foreground truncate">{fullName}</p>
              <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                <Mail className="h-3 w-3" />
                {row.email}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'location',
      header: 'Location',
      className: 'w-32',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
          <span className="text-sm text-foreground truncate">
            {row.location?.name || '—'}
          </span>
        </div>
      ),
    },
    {
      key: 'is_licensed',
      header: 'Licensed',
      className: 'w-28',
      render: (row) => (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
          row.is_licensed
            ? 'bg-green-100 text-green-700'
            : 'bg-amber-100 text-amber-700'
        }`}>
          <BadgeCheck className="h-3 w-3" />
          {row.is_licensed ? 'Yes' : 'No'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          row.is_blocked
            ? 'bg-red-100 text-red-700'
            : 'bg-green-100 text-green-700'
        }`}>
          {row.is_blocked ? 'Blocked' : 'Active'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: isViewOnly ? 'w-16' : 'w-44',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/providers/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => setPasswordProviderData(row)}
                title="Change Password"
              >
                <Lock className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setBlockProviderData(row)}
                variant={row.is_blocked ? 'default' : 'destructive'}
                title={row.is_blocked ? 'Unblock' : 'Block'}
              >
                {row.is_blocked ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <ShieldX className="h-4 w-4" />
                )}
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteProviderData(row)}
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
  if (error && !providers.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Providers</h1>
          <p className="text-muted-foreground">
            Manage healthcare providers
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
              placeholder="Search providers..."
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
            <Button onClick={() => navigate('/providers/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Provider
            </Button>
          )}
        </div>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !providers.length ? (
        /* Empty State */
        <EmptyState
          icon={<Stethoscope className="h-12 w-12" />}
          message={debouncedSearch ? `No providers found for "${debouncedSearch}"` : "No providers found"}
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
              data={providers}
              keyField="id"
              onRowClick={(row) => navigate(`/providers/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{providers.length}</span> providers
            </p>
          </div>
        </>
      )}

      {/* Block/Unblock Modal */}
      <BlockUnblockModal
        isOpen={!!blockProviderData}
        onClose={() => setBlockProviderData(null)}
        onConfirm={handleBlockToggle}
        itemName={blockProviderData ? getFullName(blockProviderData) : ''}
        isBlocked={blockProviderData?.is_blocked}
        isLoading={isBlocking || isUnblocking}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={!!passwordProviderData}
        onClose={() => setPasswordProviderData(null)}
        provider={passwordProviderData}
      />

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteProviderData}
        onClose={() => setDeleteProviderData(null)}
        onConfirm={handleDeleteProvider}
        title="Delete Provider"
        message="Are you sure you want to delete this provider?"
        itemName={deleteProviderData ? getFullName(deleteProviderData) : ''}
        isLoading={isDeleting}
      />
    </div>
  );
}
