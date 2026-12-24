import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Search, X, Eye, Trash2, Calendar, Mail, User, CheckCircle, Clock } from 'lucide-react';
import { useSupportQueries, useDeleteSupportQuery, useUpdateSupportQuery } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Table, TableActions, TableActionButton, DeleteConfirmModal, MultiLocationFilter } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Status constants
const STATUS = {
  PENDING: 10,
  IN_PROGRESS: 15,
  RESOLVED: 20,
};

// Status tabs (only show In Progress and Resolved, not Pending)
const STATUS_TABS = [
  { label: 'All', value: null },
  { label: 'In Progress', value: STATUS.IN_PROGRESS, icon: Clock },
  { label: 'Resolved', value: STATUS.RESOLVED, icon: CheckCircle },
];

const getStatusConfig = (status) => {
  switch (status) {
    case STATUS.RESOLVED:
      return {
        label: 'Resolved',
        className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
        icon: CheckCircle,
      };
    case STATUS.IN_PROGRESS:
      return {
        label: 'In Progress',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        icon: Clock,
      };
    case STATUS.PENDING:
    default:
      return {
        label: 'Pending',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        icon: Clock,
      };
  }
};

export default function SupportPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [statusFilter, setStatusFilter] = useState(null);
  const [deleteQueryData, setDeleteQueryData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useSupportQueries({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedLocations.length > 0 && { locationIds: selectedLocations }),
    ...(statusFilter && { status: statusFilter }),
  });
  const { mutate: deleteSupportQuery, isPending: isDeleting } = useDeleteSupportQuery();
  const { mutate: updateSupportQuery, isPending: isUpdating } = useUpdateSupportQuery();

  const queries = response?.data || [];

  const handleDeleteQuery = () => {
    if (!deleteQueryData) return;
    deleteSupportQuery(deleteQueryData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteQueryData(null);
        }
      },
    });
  };

  const handleToggleStatus = (query) => {
    const newStatus = query.status === STATUS.RESOLVED ? STATUS.IN_PROGRESS : STATUS.RESOLVED;
    updateSupportQuery({ id: query.id, status: newStatus });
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
      key: 'name',
      header: 'User',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate">{row.name}</p>
            <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
              <Mail className="h-3 w-3" />
              {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'message',
      header: 'Message',
      render: (row) => (
        <p className="text-sm text-foreground truncate max-w-xs">{row.message}</p>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-32',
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
      className: 'w-36',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/support/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => handleToggleStatus(row)}
            disabled={isUpdating}
            title={row.status === STATUS.RESOLVED ? 'Mark as In Progress' : 'Mark as Resolved'}
          >
            {row.status === STATUS.RESOLVED ? (
              <Clock className="h-4 w-4" />
            ) : (
              <CheckCircle className="h-4 w-4" />
            )}
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeleteQueryData(row)}
            variant="destructive"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate, isUpdating]);

  // Only show full page error if there's an error and no data
  if (error && !queries.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Support Queries</h1>
          <p className="text-muted-foreground">
            Manage customer support requests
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
              placeholder="Search by email..."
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
      ) : !queries.length ? (
        /* Empty State */
        <EmptyState
          icon={<MessageSquare className="h-12 w-12" />}
          message={
            statusFilter
              ? `No ${STATUS_TABS.find((t) => t.value === statusFilter)?.label.toLowerCase()} queries found`
              : debouncedSearch
              ? `No queries found for "${debouncedSearch}"`
              : 'No support queries found'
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
              data={queries}
              keyField="id"
              onRowClick={(row) => navigate(`/support/${row.id}`)}
            />
          </div>

          {/* Count */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{queries.length}</span> support queries
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteQueryData}
        onClose={() => setDeleteQueryData(null)}
        onConfirm={handleDeleteQuery}
        title="Delete Support Query"
        message="Are you sure you want to delete this support query?"
        itemName={deleteQueryData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}
