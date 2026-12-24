import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, ExternalLink, ChevronLeft, ChevronRight, Plus, Eye, Trash2, Pencil } from 'lucide-react';
import { usePages } from './hooks';
import { DeleteConfirmModal } from './components';
import { Button, Table, TableActions, TableActionButton, TableBadge } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

export default function PagesPage() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [deletePageData, setDeletePageData] = useState(null);
  const perPage = 20;

  const { data: response, isLoading, isFetching, error } = usePages({ page: currentPage, per_page: perPage });

  const pages = response?.data || [];
  const pagination = response?.links || {};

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
      header: 'Page',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.title}</p>
            <p className="text-xs text-muted-foreground truncate">/{row.slug}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'content',
      header: 'Type',
      className: 'w-28',
      render: (row) => (
        <TableBadge variant={typeof row.content === 'object' ? 'info' : 'default'}>
          {typeof row.content === 'object' ? 'Structured' : 'Text'}
        </TableBadge>
      ),
    },
    {
      key: 'url',
      header: 'Link',
      className: 'w-24',
      render: (row) =>
        row.url ? (
          <a
            href={row.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-primary hover:text-primary/80 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            <ExternalLink className="h-4 w-4" />
            <span>Visit</span>
          </a>
        ) : (
          <span className="text-muted-foreground/40">—</span>
        ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/pages/${row.id}`)}
            title="View Details"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => navigate(`/pages/${row.id}?mode=edit`)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeletePageData(row)}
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
  if (error && !pages.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pages</h1>

        </div>
        <Button onClick={() => navigate('/pages/add')} className="w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          Add Page
        </Button>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !pages.length ? (
        /* Empty State */
        <EmptyState
          icon={<FileText className="h-12 w-12" />}
          message="No pages found"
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
              data={pages}
              keyField="id"
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{pages.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || pages.length}</span> pages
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

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deletePageData}
        onClose={() => setDeletePageData(null)}
        page={deletePageData}
      />
    </div>
  );
}
