import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Stethoscope, Plus, Search, X, Eye, Pencil, Trash2, Calendar, CheckCircle, XCircle, Clock, ArrowDown, Image, Filter } from 'lucide-react';
import { useGalleryTreatments, useDeleteGalleryTreatment, useGalleryCategories } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Tag badge colors
const TAG_COLORS = {
  popular: 'bg-blue-100 text-blue-700',
  trending: 'bg-purple-100 text-purple-700',
  new: 'bg-green-100 text-green-700',
  featured: 'bg-yellow-100 text-yellow-700',
};

// Status constants
const STATUS = {
  ACTIVE: true,
  INACTIVE: false,
};

// Status tabs
const STATUS_TABS = [
  { label: 'All', value: null },
  { label: 'Active', value: STATUS.ACTIVE, icon: CheckCircle },
  { label: 'Inactive', value: STATUS.INACTIVE, icon: XCircle },
];

export default function TreatmentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCategoryId = searchParams.get('category_id');

  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState(initialCategoryId || '');
  const [deleteTreatmentData, setDeleteTreatmentData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(!!initialCategoryId);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  // Fetch categories for filter dropdown
  const { data: categoriesResponse } = useGalleryCategories({ is_active: true, per_page: 100 });
  const categories = categoriesResponse?.data || [];

  const { data: response, isLoading, isFetching, error } = useGalleryTreatments({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter !== null && { is_active: statusFilter }),
    ...(categoryFilter && { category_id: categoryFilter }),
    page: currentPage,
    per_page: perPage,
  });
  const { mutate: deleteTreatment, isPending: isDeleting } = useDeleteGalleryTreatment();

  const treatments = response?.data || [];
  const pagination = response?.links || {};

  const handleDeleteTreatment = () => {
    if (!deleteTreatmentData) return;
    deleteTreatment(deleteTreatmentData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteTreatmentData(null);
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

  const clearFilters = () => {
    setCategoryFilter('');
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

  // Truncate text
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
      header: 'Treatment',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
            {row.cover_image ? (
              <img src={row.cover_image} alt={row.name} className="h-full w-full object-cover" />
            ) : (
              <Stethoscope className="h-5 w-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-medium text-foreground truncate">{row.name}</p>
              {row.tag && (
                <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${TAG_COLORS[row.tag] || 'bg-gray-100 text-gray-700'}`}>
                  {row.tag_label || row.tag}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground truncate">{truncateText(row.description, 40)}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      className: 'w-36',
      render: (row) => (
        <span className="text-sm text-foreground">{row.category?.name || '—'}</span>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      className: 'w-44',
      render: (row) => (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {row.treatment_time || '—'}
          </p>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <ArrowDown className="h-3 w-3" />
            Downtime: {row.downtime || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'results_count',
      header: 'Results',
      className: 'w-24',
      render: (row) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
          <Image className="h-3 w-3 mr-1" />
          {row.results_count || 0}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          row.is_active
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-700'
        }`}>
          {row.is_active ? 'Active' : 'Inactive'}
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
            onClick={() => navigate(`/gallery/treatments/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => navigate(`/gallery/treatments/${row.id}?mode=edit`)}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteTreatmentData(row)}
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
  if (error && !treatments.length) {
    return <ErrorMessage message={error.message} />;
  }

  const activeFilterCount = (categoryFilter ? 1 : 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gallery Treatments</h1>
          <p className="text-muted-foreground">
            Manage treatments for the gallery
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Filter Toggle */}
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="w-full sm:w-auto"
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-2 h-5 w-5 rounded-full bg-primary text-white text-xs flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </Button>
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search treatments..."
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
          {/* Add Button - Hidden for providers and staff */}
          {!isViewOnly && (
            <Button onClick={() => navigate('/gallery/treatments/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Treatment
            </Button>
          )}
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-muted/30 rounded-xl p-4 border border-border/50">
          <div className="flex flex-wrap items-center gap-4">
            {/* Category Filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-foreground">Category:</label>
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Clear Filters */}
            {activeFilterCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-4">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.label}
              onClick={() => {
                setStatusFilter(tab.value);
                setCurrentPage(1);
              }}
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
      ) : !treatments.length ? (
        /* Empty State */
        <EmptyState
          icon={<Stethoscope className="h-12 w-12" />}
          message={
            statusFilter !== null
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} treatments found`
              : categoryFilter
              ? 'No treatments found in this category'
              : debouncedSearch
              ? `No treatments found for "${debouncedSearch}"`
              : 'No treatments found'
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
              data={treatments}
              keyField="id"
              onRowClick={(row) => navigate(`/gallery/treatments/${row.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{treatments.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || treatments.length}</span> treatments
            </p>
            {pagination.total > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {currentPage} of {pagination.total}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  disabled={currentPage >= pagination.total}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteTreatmentData}
        onClose={() => setDeleteTreatmentData(null)}
        onConfirm={handleDeleteTreatment}
        title="Delete Treatment"
        message={
          deleteTreatmentData?.results_count > 0
            ? `This treatment has ${deleteTreatmentData.results_count} results. Deleting it will also remove all associated before/after images.`
            : 'Are you sure you want to delete this treatment?'
        }
        itemName={deleteTreatmentData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}
