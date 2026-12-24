import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Workflow,
  Plus,
  Search,
  X,
  Eye,
  Trash2,
  Filter,
  ChevronLeft,
  ChevronRight,
  Zap,
  Clock,
  Bell,
  MapPin,
  Globe,
  ToggleLeft,
  ToggleRight,
  Play,
  Pause,
} from 'lucide-react';
import { useWorkflows, useDeleteWorkflow, useToggleWorkflow } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, DeleteConfirmModal, LocationFilterInline } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Step type icons and colors
const getStepTypeConfig = (stepType) => {
  switch (stepType) {
    case 'trigger':
      return { icon: Zap, className: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' };
    case 'delay':
      return { icon: Clock, className: 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' };
    case 'action':
      return { icon: Bell, className: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' };
    default:
      return { icon: Workflow, className: 'bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400' };
  }
};

// Step count badges component
function StepCountBadges({ steps }) {
  const counts = useMemo(() => {
    return steps?.reduce(
      (acc, step) => {
        acc[step.step_type] = (acc[step.step_type] || 0) + 1;
        return acc;
      },
      { trigger: 0, action: 0, delay: 0 }
    ) || { trigger: 0, action: 0, delay: 0 };
  }, [steps]);

  return (
    <div className="flex items-center gap-1.5">
      {counts.trigger > 0 && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
          <Zap className="h-3 w-3" />
          {counts.trigger}
        </span>
      )}
      {counts.delay > 0 && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
          <Clock className="h-3 w-3" />
          {counts.delay}
        </span>
      )}
      {counts.action > 0 && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
          <Bell className="h-3 w-3" />
          {counts.action}
        </span>
      )}
    </div>
  );
}

export default function WorkflowsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [deleteWorkflowData, setDeleteWorkflowData] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 20;
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useWorkflows({
    page: currentPage,
    limit: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter && { is_active: statusFilter === 'active' }),
    ...(locationFilter && { location_id: locationFilter }),
  });

  const { mutate: deleteWorkflow, isPending: isDeleting } = useDeleteWorkflow();
  const { mutate: toggleWorkflow, isPending: isToggling } = useToggleWorkflow();

  // Handle various API response structures
  const workflowsData = response?.data;
  const workflows = Array.isArray(workflowsData)
    ? workflowsData
    : Array.isArray(response)
      ? response
      : [];
  const pagination = response?.links || {};
  const totalRecords = response?.total || workflows.length;
  const totalPages = pagination?.last_page || Math.ceil(totalRecords / perPage);

  const handleDeleteWorkflow = () => {
    if (!deleteWorkflowData) return;
    deleteWorkflow(deleteWorkflowData.id, {
      onSuccess: () => setDeleteWorkflowData(null),
    });
  };

  const handleToggleStatus = (workflow) => {
    toggleWorkflow(workflow.id);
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
    setStatusFilter('');
    setLocationFilter('');
    setCurrentPage(1);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  if (error && !workflows.length) {
    return <ErrorMessage message={error.message} />;
  }

  const hasActiveFilters = statusFilter || locationFilter;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Workflows</h1>
          <p className="text-muted-foreground">Automate notifications and actions based on events</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search workflows..."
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
          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`h-10 px-4 rounded-xl border text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              hasActiveFilters
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-border text-foreground hover:bg-muted'
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <span className="h-5 w-5 rounded-full bg-primary text-white text-xs flex items-center justify-center">
                {(statusFilter ? 1 : 0) + (locationFilter ? 1 : 0)}
              </span>
            )}
          </button>
          {/* Add Button */}
          <Button onClick={() => navigate('/workflows/add')} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            New Workflow
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-foreground">Filter Workflows</h3>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="text-xs text-primary hover:underline">
                Clear all
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {/* Location Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Location</label>
              <LocationFilterInline
                value={locationFilter}
                onChange={(value) => {
                  setLocationFilter(value);
                  setCurrentPage(1);
                }}
                className="w-full"
              />
            </div>
            {/* Status Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !workflows.length ? (
        <EmptyState
          icon={<Workflow className="h-12 w-12" />}
          message={debouncedSearch || hasActiveFilters ? 'No workflows found matching your criteria' : 'No workflows found'}
        />
      ) : (
        <>
          {/* Workflows Grid */}
          <div className="relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-xl">
                <LoadingSpinner size="md" />
              </div>
            )}
            <div className="grid gap-4">
              {workflows.map((workflow) => (
                <div
                  key={workflow.id}
                  className="bg-card rounded-xl border border-border/50 p-5 hover:shadow-md hover:border-border transition-all cursor-pointer"
                  onClick={() => navigate(`/workflows/${workflow.id}`)}
                >
                  <div className="flex items-start justify-between gap-4">
                    {/* Left: Info */}
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className={`h-12 w-12 rounded-xl flex items-center justify-center shrink-0 ${
                        workflow.is_active
                          ? 'bg-primary/10'
                          : 'bg-muted'
                      }`}>
                        <Workflow className={`h-6 w-6 ${workflow.is_active ? 'text-primary' : 'text-muted-foreground'}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-foreground truncate">{workflow.name}</h3>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                            workflow.is_active
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                              : 'bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400'
                          }`}>
                            {workflow.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
                          {workflow.description || 'No description'}
                        </p>
                        <div className="flex items-center gap-4">
                          {/* Location */}
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            {workflow.location_id ? (
                              <>
                                <MapPin className="h-3.5 w-3.5" />
                                {workflow.location?.name || `Location ${workflow.location_id}`}
                              </>
                            ) : (
                              <>
                                <Globe className="h-3.5 w-3.5" />
                                Global
                              </>
                            )}
                          </span>
                          {/* Step counts */}
                          <StepCountBadges steps={workflow.steps} />
                        </div>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {/* Toggle Status */}
                      <button
                        onClick={() => handleToggleStatus(workflow)}
                        disabled={isToggling}
                        className={`p-2 rounded-lg transition-colors ${
                          workflow.is_active
                            ? 'text-green-600 hover:bg-green-100 dark:hover:bg-green-900/30'
                            : 'text-muted-foreground hover:bg-muted'
                        }`}
                        title={workflow.is_active ? 'Deactivate' : 'Activate'}
                      >
                        {workflow.is_active ? (
                          <Play className="h-5 w-5" />
                        ) : (
                          <Pause className="h-5 w-5" />
                        )}
                      </button>
                      {/* View */}
                      <button
                        onClick={() => navigate(`/workflows/${workflow.id}`)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        title="View"
                      >
                        <Eye className="h-5 w-5" />
                      </button>
                      {/* Delete */}
                      <button
                        onClick={() => setDeleteWorkflowData(workflow)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-medium text-foreground">{workflows.length}</span> of{' '}
                <span className="font-medium text-foreground">{totalRecords}</span> workflows
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage <= 1}
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`h-9 w-9 rounded-lg text-sm font-medium transition-all ${
                        currentPage === pageNum
                          ? 'bg-primary text-white shadow-sm'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= totalPages}
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteWorkflowData}
        onClose={() => setDeleteWorkflowData(null)}
        onConfirm={handleDeleteWorkflow}
        title="Delete Workflow"
        message="Are you sure you want to delete this workflow? This action cannot be undone."
        itemName={deleteWorkflowData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}
