import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus, Search, X, Eye, Pencil, Trash2, Calendar, Link, CheckCircle, XCircle } from 'lucide-react';
import { useBlogs, useDeleteBlog } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  INACTIVE: 0,
  ACTIVE: 1,
};

const getStatusConfig = (status) => {
  switch (status) {
    case STATUS.ACTIVE:
      return {
        label: 'Active',
        className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
        icon: CheckCircle,
      };
    case STATUS.INACTIVE:
    default:
      return {
        label: 'Inactive',
        className: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
        icon: XCircle,
      };
  }
};

export default function BlogsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteBlogData, setDeleteBlogData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useBlogs({
    ...(debouncedSearch && { search: debouncedSearch }),
  });
  const { mutate: deleteBlog, isPending: isDeleting } = useDeleteBlog();

  const blogs = response?.data || [];

  const handleDeleteBlog = () => {
    if (!deleteBlogData) return;
    deleteBlog(deleteBlogData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteBlogData(null);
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
      header: 'Blog',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-12 w-16 rounded-xl bg-muted/50 flex items-center justify-center shrink-0 overflow-hidden">
            {row.image_url ? (
              <img src={row.image_url} alt={row.title} className="h-full w-full object-cover" />
            ) : (
              <FileText className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.title}</p>
            <p className="text-xs text-muted-foreground truncate max-w-xs">{row.description}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'cta_link',
      header: 'CTA Link',
      className: 'w-48',
      render: (row) => (
        <a
          href={row.cta_link}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-primary hover:underline truncate flex items-center gap-1.5 max-w-[180px]"
          onClick={(e) => e.stopPropagation()}
        >
          <Link className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{row.cta_link}</span>
        </a>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => {
        const config = getStatusConfig(row.status);
        const Icon = config.icon;
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.className}`}>
            <Icon className="h-3 w-3" />
            {config.label}
          </span>
        );
      },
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
            onClick={() => navigate(`/blogs/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => navigate(`/blogs/${row.id}?mode=edit`)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeleteBlogData(row)}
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
  if (error && !blogs.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Blogs</h1>
          <p className="text-muted-foreground">
            Manage blog posts and articles
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search blogs..."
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
          <Button onClick={() => navigate('/blogs/add')} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Add Blog
          </Button>
        </div>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !blogs.length ? (
        /* Empty State */
        <EmptyState
          icon={<FileText className="h-12 w-12" />}
          message={debouncedSearch ? `No blogs found for "${debouncedSearch}"` : "No blogs found"}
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
              data={blogs}
              keyField="id"
              onRowClick={(row) => navigate(`/blogs/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{blogs.length}</span> blogs
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteBlogData}
        onClose={() => setDeleteBlogData(null)}
        onConfirm={handleDeleteBlog}
        title="Delete Blog"
        message="Are you sure you want to delete this blog?"
        itemName={deleteBlogData?.title}
        isLoading={isDeleting}
      />
    </div>
  );
}
