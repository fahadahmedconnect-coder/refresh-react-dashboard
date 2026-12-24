import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ImageIcon, Plus, Search, X, Eye, Pencil, Trash2, Calendar, CheckCircle, XCircle, Star, ShieldCheck, Filter } from 'lucide-react';
import { useGalleryResults, useDeleteGalleryResult, useGalleryTreatments } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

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

export default function ResultsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTreatmentId = searchParams.get('treatment_id');

  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [treatmentFilter, setTreatmentFilter] = useState(initialTreatmentId || '');
  const [featuredFilter, setFeaturedFilter] = useState(false);
  const [deleteResultData, setDeleteResultData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(!!initialTreatmentId);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  // Fetch treatments for filter dropdown
  const { data: treatmentsResponse } = useGalleryTreatments({ is_active: true, per_page: 100 });
  const treatments = treatmentsResponse?.data || [];

  const { data: response, isLoading, isFetching, error } = useGalleryResults({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter !== null && { is_active: statusFilter }),
    ...(treatmentFilter && { treatment_id: treatmentFilter }),
    ...(featuredFilter && { is_featured: true }),
    page: currentPage,
    per_page: perPage,
  });
  const { mutate: deleteResult, isPending: isDeleting } = useDeleteGalleryResult();

  const results = response?.data || [];
  const pagination = response?.links || {};

  const handleDeleteResult = () => {
    if (!deleteResultData) return;
    deleteResult(deleteResultData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteResultData(null);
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
    setTreatmentFilter('');
    setFeaturedFilter(false);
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
      key: 'images',
      header: 'Before & After',
      className: 'w-48',
      render: (row) => (
        <div className="flex gap-1">
          <div className="h-12 w-16 rounded-lg overflow-hidden border border-border/50">
            {row.before_image ? (
              <img src={row.before_image} alt="Before" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-muted flex items-center justify-center">
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="h-12 w-16 rounded-lg overflow-hidden border border-border/50">
            {row.after_image ? (
              <img src={row.after_image} alt="After" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-muted flex items-center justify-center">
                <ImageIcon className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'patient',
      header: 'Patient',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-foreground truncate">{row.patient_name || '—'}</p>
          <p className="text-xs text-muted-foreground">
            {row.patient_age ? `${row.patient_age} years` : '—'} • {row.patient_gender || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'treatment',
      header: 'Treatment',
      className: 'w-40',
      render: (row) => (
        <span className="text-sm text-foreground">{row.treatment?.name || '—'}</span>
      ),
    },
    {
      key: 'badges',
      header: 'Badges',
      className: 'w-32',
      render: (row) => (
        <div className="flex items-center gap-1">
          {row.is_verified && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700" title="Verified">
              <ShieldCheck className="h-3 w-3 mr-0.5" />
              Verified
            </span>
          )}
          {row.is_featured && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700" title="Featured">
              <Star className="h-3 w-3 mr-0.5" />
              Featured
            </span>
          )}
          {!row.is_verified && !row.is_featured && (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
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
            onClick={() => navigate(`/gallery/results/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => navigate(`/gallery/results/${row.id}?mode=edit`)}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteResultData(row)}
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
  if (error && !results.length) {
    return <ErrorMessage message={error.message} />;
  }

  const activeFilterCount = (treatmentFilter ? 1 : 0) + (featuredFilter ? 1 : 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gallery Results</h1>
          <p className="text-muted-foreground">
            Manage before & after images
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
              placeholder="Search by patient..."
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
          {!isViewOnly && (
            <Button onClick={() => navigate('/gallery/results/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Result
            </Button>
          )}
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-muted/30 rounded-xl p-4 border border-border/50">
          <div className="flex flex-wrap items-center gap-4">
            {/* Treatment Filter */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-foreground">Treatment:</label>
              <select
                value={treatmentFilter}
                onChange={(e) => {
                  setTreatmentFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Treatments</option>
                {treatments.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>

            {/* Featured Filter */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredFilter}
                onChange={(e) => {
                  setFeaturedFilter(e.target.checked);
                  setCurrentPage(1);
                }}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm font-medium text-foreground flex items-center gap-1">
                <Star className="h-4 w-4 text-yellow-500" />
                Featured only
              </span>
            </label>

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

      {/* Loading State */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !results.length ? (
        <EmptyState
          icon={<ImageIcon className="h-12 w-12" />}
          message={
            statusFilter !== null
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} results found`
              : treatmentFilter
              ? 'No results found for this treatment'
              : featuredFilter
              ? 'No featured results found'
              : debouncedSearch
              ? `No results found for "${debouncedSearch}"`
              : 'No results found'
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
              data={results}
              keyField="id"
              onRowClick={(row) => navigate(`/gallery/results/${row.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{results.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || results.length}</span> results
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
        isOpen={!!deleteResultData}
        onClose={() => setDeleteResultData(null)}
        onConfirm={handleDeleteResult}
        title="Delete Result"
        message="Are you sure you want to delete this before & after result?"
        itemName={deleteResultData?.patient_name || 'this result'}
        isLoading={isDeleting}
      />
    </div>
  );
}
