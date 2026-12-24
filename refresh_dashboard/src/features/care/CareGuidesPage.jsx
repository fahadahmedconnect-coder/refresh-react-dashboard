import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Plus, Search, X, Eye, Pencil, Trash2, Calendar, CheckCircle, XCircle, Star, Clock, FolderHeart } from 'lucide-react';
import { useCareGuides, useDeleteCareGuide, useCareCategories } from './hooks';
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

// Guide type labels
const TYPE_LABELS = {
  preparation: 'Preparation',
  aftercare: 'Aftercare',
  what_to_avoid: 'What to Avoid',
};

export default function CareGuidesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [deleteGuideData, setDeleteGuideData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useCareGuides({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter !== null && { is_active: statusFilter }),
    ...(categoryFilter && { category_id: categoryFilter }),
  });
  const { data: categoriesResponse } = useCareCategories();
  const { mutate: deleteGuide, isPending: isDeleting } = useDeleteCareGuide();

  const guides = response?.data || [];
  const categories = categoriesResponse?.data || [];

  const handleDeleteGuide = () => {
    if (!deleteGuideData) return;
    deleteGuide(deleteGuideData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteGuideData(null);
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
      key: 'title',
      header: 'Guide',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-medium text-foreground truncate">{row.title}</p>
              {row.is_featured && (
                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
              )}
            </div>
            <p className="text-xs text-muted-foreground truncate">{truncateText(row.summary, 40)}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      className: 'w-40',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <FolderHeart className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm text-foreground">{row.category?.name || '—'}</span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      className: 'w-32',
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
          row.type === 'preparation'
            ? 'bg-blue-100 text-blue-700'
            : row.type === 'aftercare'
            ? 'bg-purple-100 text-purple-700'
            : row.type === 'what_to_avoid'
            ? 'bg-red-100 text-red-700'
            : 'bg-gray-100 text-gray-700'
        }`}>
          {row.type_label || TYPE_LABELS[row.type] || row.type}
        </span>
      ),
    },
    {
      key: 'read_time',
      header: 'Read Time',
      className: 'w-28',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-sm text-foreground">{row.read_time_label || `${row.read_time} min`}</span>
        </div>
      ),
    },
    {
      key: 'is_active',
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
      className: isViewOnly ? 'w-16' : 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/care/guides/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => navigate(`/care/guides/${row.id}?mode=edit`)}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteGuideData(row)}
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
  if (error && !guides.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Care Guides</h1>
          <p className="text-muted-foreground">
            Manage care instructions and guides
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search guides..."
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
            <Button onClick={() => navigate('/care/guides/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Guide
            </Button>
          )}
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-4">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab.value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.label}
              onClick={() => setStatusFilter(tab.value)}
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
      ) : !guides.length ? (
        /* Empty State */
        <EmptyState
          icon={<BookOpen className="h-12 w-12" />}
          message={
            statusFilter !== null
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} guides found`
              : debouncedSearch
              ? `No guides found for "${debouncedSearch}"`
              : 'No care guides found'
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
              data={guides}
              keyField="id"
              onRowClick={(row) => navigate(`/care/guides/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{guides.length}</span> guides
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteGuideData}
        onClose={() => setDeleteGuideData(null)}
        onConfirm={handleDeleteGuide}
        title="Delete Guide"
        message="Are you sure you want to delete this care guide?"
        itemName={deleteGuideData?.title}
        isLoading={isDeleting}
      />
    </div>
  );
}
