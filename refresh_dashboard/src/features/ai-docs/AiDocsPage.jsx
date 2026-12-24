import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus, Search, X, Eye, Pencil, Trash2, Calendar, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { useAiDocs, useDeleteAiDoc } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  INDEXED: 'indexed',
  PENDING: 'pending',
  FAILED: 'failed',
};

// Status tabs
const STATUS_TABS = [
  { label: 'All', value: null },
  { label: 'Indexed', value: STATUS.INDEXED, icon: CheckCircle },
  { label: 'Pending', value: STATUS.PENDING, icon: Clock },
  { label: 'Failed', value: STATUS.FAILED, icon: AlertCircle },
];

export default function AiDocsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [deleteDocData, setDeleteDocData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useAiDocs({
    page: currentPage,
    limit: 10,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter && { status: statusFilter }),
  });
  const { mutate: deleteAiDoc, isPending: isDeleting } = useDeleteAiDoc();

  const documents = response?.data || [];
  const pagination = response?.pagination || {};

  const handleDeleteDoc = () => {
    if (!deleteDocData) return;
    deleteAiDoc(deleteDocData.id, {
      onSuccess: () => {
        setDeleteDocData(null);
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

  // Format file size
  const formatFileSize = (bytes) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Get status badge
  const getStatusBadge = (status) => {
    const statusConfig = {
      indexed: { bg: 'bg-green-100 text-green-700', icon: CheckCircle },
      pending: { bg: 'bg-yellow-100 text-yellow-700', icon: Clock },
      failed: { bg: 'bg-red-100 text-red-700', icon: AlertCircle },
    };
    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${config.bg}`}>
        <Icon className="h-3 w-3" />
        {status?.charAt(0).toUpperCase() + status?.slice(1)}
      </span>
    );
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
      header: 'Document',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.original_name || 'Untitled'}</p>
            <p className="text-xs text-muted-foreground">
              {row.chunk_count || 0} chunks
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'size',
      header: 'Size',
      className: 'w-24',
      render: (row) => (
        <p className="text-sm text-foreground">{formatFileSize(row.file_size)}</p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-32',
      render: (row) => getStatusBadge(row.status),
    },
    {
      key: 'indexedAt',
      header: 'Indexed',
      className: 'w-36',
      render: (row) => (
        <p className="text-sm text-foreground flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
          {formatDate(row.indexed_at)}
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
      className: 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/ai-docs/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => navigate(`/ai-docs/${row.id}?mode=edit`)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeleteDocData(row)}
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
  if (error && !documents.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AI Knowledge Base</h1>
          <p className="text-muted-foreground">
            Manage documents for AI chatbot
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search documents..."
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
          <Button onClick={() => navigate('/ai-docs/add')} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Add Document
          </Button>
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
      ) : !documents.length ? (
        /* Empty State */
        <EmptyState
          icon={<FileText className="h-12 w-12" />}
          message={
            statusFilter
              ? `No ${statusFilter} documents found`
              : debouncedSearch
              ? `No documents found for "${debouncedSearch}"`
              : 'No documents found'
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
              data={documents}
              keyField="id"
              onRowClick={(row) => navigate(`/ai-docs/${row.id}`)}
              currentPage={currentPage}
              perPage={10}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{documents.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total || 0}</span> documents
            </p>
            {pagination.total_pages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {currentPage} of {pagination.total_pages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(pagination.total_pages, p + 1))}
                  disabled={currentPage >= pagination.total_pages}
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
        isOpen={!!deleteDocData}
        onClose={() => setDeleteDocData(null)}
        onConfirm={handleDeleteDoc}
        title="Delete Document"
        message="Are you sure you want to delete this document? This will remove it from the AI knowledge base."
        itemName={deleteDocData?.original_name}
        isLoading={isDeleting}
      />
    </div>
  );
}
