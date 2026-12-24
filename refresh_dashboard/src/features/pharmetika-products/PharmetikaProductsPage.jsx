import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Search, X, Eye, RefreshCw, CheckCircle, XCircle, Snowflake, FlaskConical, Link2, Calendar, DollarSign, ChevronLeft, ChevronRight, Truck } from 'lucide-react';
import { usePharmetikaProducts, useSyncPharmetikaFormulary } from './hooks';
import { useSyncShippingMethods } from '@/features/orders/hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, Table, TableActions, TableActionButton, TableBadge, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status filter options
const STATUS_OPTIONS = [
  { value: null, label: 'All Status' },
  { value: true, label: 'Active' },
  { value: false, label: 'Inactive' },
];

export default function PharmetikaProductsPage() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [isActiveFilter, setIsActiveFilter] = useState(null);
  const [syncMessage, setSyncMessage] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  // Fetch products
  const { data: response, isLoading, isFetching, error } = usePharmetikaProducts({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedLocations.length > 0 && { location_id: selectedLocations[0] }),
    ...(isActiveFilter !== null && { is_active: isActiveFilter }),
  });

  // Sync mutations
  const { mutate: syncFormulary, isPending: isSyncing } = useSyncPharmetikaFormulary();
  const { mutate: syncShipping, isPending: isSyncingShipping } = useSyncShippingMethods();

  const products = response?.data || [];
  const pagination = response?.links || {};

  // Handle sync formulary
  const handleSync = () => {
    setSyncMessage(null);
    const locationId = selectedLocations.length > 0 ? selectedLocations[0] : null;
    syncFormulary(locationId, {
      onSuccess: (response) => {
        setSyncMessage({
          type: 'success',
          text: `Formulary Synced: ${response.data?.created || 0} created, ${response.data?.updated || 0} updated`,
        });
        setTimeout(() => setSyncMessage(null), 5000);
      },
      onError: (error) => {
        setSyncMessage({
          type: 'error',
          text: error.response?.data?.message || 'Failed to sync formulary',
        });
        setTimeout(() => setSyncMessage(null), 5000);
      },
    });
  };

  // Handle sync shipping methods
  const handleSyncShipping = () => {
    setSyncMessage(null);
    syncShipping(undefined, {
      onSuccess: (response) => {
        setSyncMessage({
          type: 'success',
          text: `Shipping Methods Synced: ${response.data?.created || 0} created, ${response.data?.updated || 0} updated`,
        });
        setTimeout(() => setSyncMessage(null), 5000);
      },
      onError: (error) => {
        setSyncMessage({
          type: 'error',
          text: error.response?.data?.message || 'Failed to sync shipping methods',
        });
        setTimeout(() => setSyncMessage(null), 5000);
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Format price
  const formatPrice = (price) => {
    if (price === null || price === undefined) return '—';
    return `$${Number(price).toFixed(2)}`;
  };

  // Table columns
  const columns = useMemo(() => [
    {
      key: 'identifier',
      header: 'Identifier',
      className: 'w-32',
      render: (row) => (
        <span className="font-mono text-sm font-medium text-foreground">{row.identifier}</span>
      ),
    },
    {
      key: 'name',
      header: 'Name',
      className: 'min-w-[200px]',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-foreground truncate">{row.name}</p>
          {row.unit_of_measure && (
            <p className="text-xs text-muted-foreground">{row.unit_of_measure}</p>
          )}
        </div>
      ),
    },
    {
      key: 'flags',
      header: 'Flags',
      className: 'w-24',
      render: (row) => (
        <div className="flex items-center gap-2">
          {row.requires_cold_pack && (
            <div className="h-7 w-7 rounded-lg bg-blue-100 flex items-center justify-center" title="Requires Cold Pack">
              <Snowflake className="h-4 w-4 text-blue-600" />
            </div>
          )}
          {row.require_reason_for_compounding && (
            <div className="h-7 w-7 rounded-lg bg-purple-100 flex items-center justify-center" title="GLP-1 (Requires Reason)">
              <FlaskConical className="h-4 w-4 text-purple-600" />
            </div>
          )}
          {!row.requires_cold_pack && !row.require_reason_for_compounding && (
            <span className="text-muted-foreground text-sm">—</span>
          )}
        </div>
      ),
    },
    {
      key: 'price',
      header: 'Price',
      className: 'w-28',
      render: (row) => (
        <span className="text-sm font-medium text-foreground">{formatPrice(row.pharmetika_price)}</span>
      ),
    },
    {
      key: 'linked',
      header: 'Linked Meds',
      className: 'w-28',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Link2 className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">{row.linked_medications_count || 0}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-24',
      render: (row) => (
        <TableBadge variant={row.is_active ? 'success' : 'secondary'}>
          {row.is_active ? 'Active' : 'Inactive'}
        </TableBadge>
      ),
    },
    {
      key: 'last_synced',
      header: 'Last Synced',
      className: 'w-40',
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.last_synced_at)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-16',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/pharmetika-products/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate]);

  if (error && !products.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pharmetika Products</h1>
          <p className="text-muted-foreground">
            Manage synced formulary products from Pharmetika
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Location Filter */}
          <MultiLocationFilter
            selectedLocations={selectedLocations}
            onChange={setSelectedLocations}
          />
          {/* Status Filter */}
          <select
            value={isActiveFilter === null ? '' : isActiveFilter.toString()}
            onChange={(e) => {
              const val = e.target.value;
              setIsActiveFilter(val === '' ? null : val === 'true');
              setCurrentPage(1);
            }}
            className="h-10 px-3 pr-8 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={String(option.value)} value={option.value === null ? '' : option.value.toString()}>
                {option.label}
              </option>
            ))}
          </select>
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search products..."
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
          {/* Sync Buttons */}
          <Button
            onClick={handleSyncShipping}
            disabled={isSyncingShipping}
            variant="outline"
          >
            <Truck className={`h-4 w-4 mr-2 ${isSyncingShipping ? 'animate-spin' : ''}`} />
            {isSyncingShipping ? 'Syncing...' : 'Sync Shipping'}
          </Button>
          <Button
            onClick={handleSync}
            disabled={isSyncing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Sync Formulary'}
          </Button>
        </div>
      </div>

      {/* Sync Message */}
      {syncMessage && (
        <div className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl ${
          syncMessage.type === 'success'
            ? 'bg-green-50 border border-green-200'
            : 'bg-red-50 border border-red-200'
        }`}>
          <div className="flex items-center gap-2">
            {syncMessage.type === 'success' ? (
              <CheckCircle className="h-5 w-5 text-green-600" />
            ) : (
              <XCircle className="h-5 w-5 text-red-600" />
            )}
            <p className={`text-sm font-medium ${
              syncMessage.type === 'success' ? 'text-green-700' : 'text-red-700'
            }`}>
              {syncMessage.text}
            </p>
          </div>
          <button
            onClick={() => setSyncMessage(null)}
            className={`p-1 rounded-lg transition-colors ${
              syncMessage.type === 'success'
                ? 'hover:bg-green-100 text-green-600'
                : 'hover:bg-red-100 text-red-600'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Stats */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Package className="h-4 w-4" />
        <span>{pagination.total_records || products.length} products</span>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !products.length ? (
        <EmptyState
          icon={<Package className="h-12 w-12" />}
          message={
            debouncedSearch
              ? `No products found for "${debouncedSearch}"`
              : "No Pharmetika products found. Click 'Sync Formulary' to import products."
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
              data={products}
              keyField="id"
              onRowClick={(row) => navigate(`/pharmetika-products/${row.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{products.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || products.length}</span> products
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
