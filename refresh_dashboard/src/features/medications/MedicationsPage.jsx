import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pill, Plus, Search, X, Eye, Pencil, Trash2, Calendar, DollarSign, CheckCircle, XCircle, RefreshCw, HelpCircle, Link2, Package, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useMedications, useDeleteMedication, useSyncFormulary } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  ACTIVE: 1,
  INACTIVE: 0,
};

// Status tabs
const STATUS_TABS = [
  { label: 'All', value: null },
  { label: 'Active', value: STATUS.ACTIVE, icon: CheckCircle },
  { label: 'Inactive', value: STATUS.INACTIVE, icon: XCircle },
];

export default function MedicationsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [statusFilter, setStatusFilter] = useState(null);
  const [popularFilter, setPopularFilter] = useState(null);
  const [deleteMedicationData, setDeleteMedicationData] = useState(null);
  const [syncMessage, setSyncMessage] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 20;
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useMedications({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
    ...(statusFilter !== null && { status: statusFilter }),
    ...(popularFilter !== null && { is_popular: popularFilter }),
  });
  const { mutate: deleteMedication, isPending: isDeleting } = useDeleteMedication();
  const { mutate: syncFormulary, isPending: isSyncing } = useSyncFormulary();

  const handleSyncFormulary = () => {
    setSyncMessage(null);
    syncFormulary(undefined, {
      onSuccess: (response) => {
        if (response.code === 200 || response.status) {
          setSyncMessage({ type: 'success', text: 'Formulary synced successfully from Pharmetika!' });
          setTimeout(() => setSyncMessage(null), 5000);
        }
      },
      onError: (error) => {
        setSyncMessage({ type: 'error', text: error.response?.data?.message || 'Failed to sync formulary. Please try again.' });
        setTimeout(() => setSyncMessage(null), 5000);
      },
    });
  };

  const medications = response?.data || [];
  const pagination = response?.links || {};
  const totalRecords = pagination.total_records || medications.length;
  const totalPages = pagination.total || 1;

  const handleDeleteMedication = () => {
    if (!deleteMedicationData) return;
    deleteMedication(deleteMedicationData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteMedicationData(null);
        }
      },
    });
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const handlePopularFilterChange = (value) => {
    setPopularFilter(value);
    setCurrentPage(1);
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

  // Format price
  const formatPrice = (price) => {
    if (price === null || price === undefined) return '—';
    return `$${Number(price).toFixed(2)}`;
  };

  // Truncate description
  const truncateText = (text, maxLength = 50) => {
    if (!text) return '—';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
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
      key: 'name',
      header: 'Medication',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.image_url ? (
              <img src={row.image_url} alt={row.name} className="h-full w-full object-cover" />
            ) : (
              <Pill className="h-5 w-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.name}</p>
            <p className="text-xs text-muted-foreground truncate">{truncateText(row.description, 40)}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      className: 'w-28',
      render: (row) => (
        <p className="text-sm font-medium text-foreground flex items-center gap-1">
          <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
          {formatPrice(row.price).replace('$', '')}
        </p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          row.status === 1
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-700'
        }`}>
          {row.status === 1 ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'is_popular',
      header: 'Popular',
      className: 'w-24',
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          row.is_popular
            ? 'bg-amber-100 text-amber-700'
            : 'bg-gray-100 text-gray-500'
        }`}>
          {row.is_popular ? (
            <><Star className="h-3 w-3 mr-1 fill-current" />Popular</>
          ) : (
            '—'
          )}
        </span>
      ),
    },
    {
      key: 'pharmetika',
      header: 'Pharmetika',
      className: 'w-36',
      render: (row) => {
        if (row.pharmetika_product) {
          return (
            <div className="flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5 text-green-600" />
              <span className="text-xs font-mono font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full truncate max-w-[100px]" title={row.pharmetika_product.identifier}>
                {row.pharmetika_product.identifier}
              </span>
            </div>
          );
        }
        return (
          <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full">
            Not Linked
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      header: 'Created',
      className: 'w-40',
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
      className: isViewOnly ? 'w-24' : 'w-40',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/medications/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => navigate(`/medications/${row.id}/questions`)}
                title="Questions"
              >
                <HelpCircle className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => navigate(`/medications/${row.id}?mode=edit`)}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteMedicationData(row)}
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
  if (error && !medications.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Medications</h1>
          <p className="text-muted-foreground">
            Manage medication catalog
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
              placeholder="Search medications..."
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
          {/* Sync Button - Hidden for providers and staff */}
          {!isViewOnly && (
            <Button
              variant="outline"
              onClick={handleSyncFormulary}
              disabled={isSyncing}
              className="w-full sm:w-auto"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Syncing...' : 'Sync Pharmetika'}
            </Button>
          )}
          {/* Add Button - Hidden for providers and staff */}
          {!isViewOnly && (
            <Button onClick={() => navigate('/medications/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Medication
            </Button>
          )}
        </div>
      </div>

      {/* Sync Message */}
      {syncMessage && (
        <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl ${
          syncMessage.type === 'success'
            ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
            : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center gap-2">
            {syncMessage.type === 'success' ? (
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            ) : (
              <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
            )}
            <p className={`text-sm font-medium ${
              syncMessage.type === 'success'
                ? 'text-green-700 dark:text-green-300'
                : 'text-red-700 dark:text-red-300'
            }`}>
              {syncMessage.text}
            </p>
          </div>
          <button
            onClick={() => setSyncMessage(null)}
            className={`p-1 rounded-lg transition-colors ${
              syncMessage.type === 'success'
                ? 'hover:bg-green-100 dark:hover:bg-green-800 text-green-600 dark:text-green-400'
                : 'hover:bg-red-100 dark:hover:bg-red-800 text-red-600 dark:text-red-400'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        {/* Status Filter */}
        <div className="flex items-center gap-2">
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

        {/* Popular Toggle */}
        <button
          onClick={() => handlePopularFilterChange(popularFilter === true ? null : true)}
          className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
            popularFilter === true
              ? 'bg-amber-500 text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground border border-border'
          }`}
        >
          <Star className={`h-4 w-4 ${popularFilter === true ? 'fill-current' : ''}`} />
          Popular Only
        </button>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !medications.length ? (
        /* Empty State */
        <EmptyState
          icon={<Pill className="h-12 w-12" />}
          message={
            statusFilter !== null
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} medications found`
              : debouncedSearch
              ? `No medications found for "${debouncedSearch}"`
              : 'No medications found'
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
              data={medications}
              keyField="id"
              onRowClick={(row) => navigate(`/medications/${row.id}`)}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-4">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{medications.length}</span> of{' '}
              <span className="font-medium text-foreground">{totalRecords}</span> medications
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || isFetching}
                className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || isFetching}
                className="p-2 rounded-lg border border-border hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteMedicationData}
        onClose={() => setDeleteMedicationData(null)}
        onConfirm={handleDeleteMedication}
        title="Delete Medication"
        message="Are you sure you want to delete this medication?"
        itemName={deleteMedicationData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}
