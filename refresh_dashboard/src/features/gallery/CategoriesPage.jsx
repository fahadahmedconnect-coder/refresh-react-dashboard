import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Plus, Search, X, Eye, Pencil, Trash2, Calendar, CheckCircle, XCircle, Syringe, Sparkles, Scissors, Leaf, Heart, Eye as EyeIcon, Smile } from 'lucide-react';
import { useGalleryCategories, useDeleteGalleryCategory } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Icon mapping
const ICON_MAP = {
  syringe: Syringe,
  sparkles: Sparkles,
  scissors: Scissors,
  leaf: Leaf,
  heart: Heart,
  eye: EyeIcon,
  smile: Smile,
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

export default function CategoriesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnly = isProvider || isStaff;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [deleteCategoryData, setDeleteCategoryData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  const { data: response, isLoading, isFetching, error } = useGalleryCategories({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter !== null && { is_active: statusFilter }),
    page: currentPage,
    per_page: perPage,
  });
  const { mutate: deleteCategory, isPending: isDeleting } = useDeleteGalleryCategory();

  const categories = response?.data || [];
  const pagination = response?.links || {};

  const handleDeleteCategory = () => {
    if (!deleteCategoryData) return;
    deleteCategory(deleteCategoryData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteCategoryData(null);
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

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Get icon component
  const getIconComponent = (iconName) => {
    return ICON_MAP[iconName] || FolderOpen;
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
      header: 'Category',
      render: (row) => {
        const IconComponent = getIconComponent(row.icon);
        return (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <IconComponent className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-foreground truncate">{row.name}</p>
              <p className="text-xs text-muted-foreground truncate">{row.slug}</p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'treatments_count',
      header: 'Treatments',
      className: 'w-28',
      render: (row) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
          {row.treatments_count || 0}
        </span>
      ),
    },
    {
      key: 'sort_order',
      header: 'Order',
      className: 'w-20',
      render: (row) => (
        <span className="text-sm text-muted-foreground font-mono">{row.sort_order}</span>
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
            onClick={() => navigate(`/gallery/categories/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          {!isViewOnly && (
            <>
              <TableActionButton
                onClick={() => navigate(`/gallery/categories/${row.id}?mode=edit`)}
                title="Edit"
              >
                <Pencil className="h-4 w-4" />
              </TableActionButton>
              <TableActionButton
                onClick={() => setDeleteCategoryData(row)}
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
  if (error && !categories.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gallery Categories</h1>
          <p className="text-muted-foreground">
            Manage treatment categories for the gallery
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search categories..."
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
            <Button onClick={() => navigate('/gallery/categories/add')} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Category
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
      ) : !categories.length ? (
        /* Empty State */
        <EmptyState
          icon={<FolderOpen className="h-12 w-12" />}
          message={
            statusFilter !== null
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} categories found`
              : debouncedSearch
              ? `No categories found for "${debouncedSearch}"`
              : 'No categories found'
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
              data={categories}
              keyField="id"
              onRowClick={(row) => navigate(`/gallery/categories/${row.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{categories.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || categories.length}</span> categories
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
        isOpen={!!deleteCategoryData}
        onClose={() => setDeleteCategoryData(null)}
        onConfirm={handleDeleteCategory}
        title="Delete Category"
        message={
          deleteCategoryData?.treatments_count > 0
            ? `This category has ${deleteCategoryData.treatments_count} treatments. Deleting it will also remove all associated treatments and results.`
            : 'Are you sure you want to delete this category?'
        }
        itemName={deleteCategoryData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}
