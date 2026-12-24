import { useState, useMemo } from 'react';
import { Tag, Plus, Search, X, Edit2, Trash2, Filter, ChevronLeft, ChevronRight, Loader2, Save, Pill, Eye, Check, Link2 } from 'lucide-react';
import { useRecommendationTags, useRecommendationTag, useCreateRecommendationTag, useUpdateRecommendationTag, useDeleteRecommendationTag } from './hooks';
import { useMedications } from '@/features/medications/hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Tag categories
const TAG_CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'goals', label: 'Goals' },
  { value: 'symptoms', label: 'Symptoms' },
  { value: 'demographics', label: 'Demographics' },
  { value: 'preferences', label: 'Preferences' },
  { value: 'custom', label: 'Custom' },
];

const CATEGORY_COLORS = {
  goals: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  symptoms: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  demographics: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  preferences: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  custom: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400',
};

export default function RecommendationTagsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [usedFilter, setUsedFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteTagData, setDeleteTagData] = useState(null);
  const [editingTag, setEditingTag] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingTagId, setViewingTagId] = useState(null);
  const perPage = 20;

  const debouncedSearch = useDebounce(searchQuery, 500);

  // Build query params
  const queryParams = useMemo(() => {
    const params = {
      is_active: true,
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch) params.search = debouncedSearch;
    if (categoryFilter) params.category = categoryFilter;
    if (usedFilter === 'true') params.used = true;
    return params;
  }, [debouncedSearch, categoryFilter, usedFilter, currentPage, perPage]);

  const { data: response, isLoading, isFetching, error } = useRecommendationTags(queryParams);
  const { mutate: createTag, isPending: isCreating } = useCreateRecommendationTag();
  const { mutate: updateTag, isPending: isUpdating } = useUpdateRecommendationTag();
  const { mutate: deleteTag, isPending: isDeleting } = useDeleteRecommendationTag();

  const tags = response?.data?.rows || response?.data || [];
  const pagination = response?.links || {};

  // Server-side pagination
  const totalRecords = pagination.total_records || tags.length;
  const totalPages = pagination.total || 1;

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
    setUsedFilter('');
    setCurrentPage(1);
  };

  const handleDeleteTag = () => {
    if (!deleteTagData) return;
    deleteTag(deleteTagData.id, {
      onSuccess: () => setDeleteTagData(null),
    });
  };

  const hasActiveFilters = categoryFilter || usedFilter;

  if (error && !tags.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Recommendation Tags</h1>
          <p className="text-muted-foreground">Manage tags for quiz recommendations</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tags..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full sm:w-56 h-10 pl-10 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            />
            {searchQuery && (
              <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {/* Filter Button */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`h-10 px-4 rounded-xl border text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              hasActiveFilters ? 'border-primary bg-primary/10 text-primary' : 'border-border text-foreground hover:bg-muted'
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {hasActiveFilters && (
              <span className="h-5 w-5 rounded-full bg-primary text-white text-xs flex items-center justify-center">
                {(categoryFilter ? 1 : 0) + (usedFilter ? 1 : 0)}
              </span>
            )}
          </button>
          {/* Add Button */}
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Tag
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-foreground">Filter Tags</h3>
            {hasActiveFilters && (
              <button onClick={clearFilters} className="text-xs text-primary hover:underline">
                Clear all
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {/* Category Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                {TAG_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
            </div>
            {/* Used Filter */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Usage</label>
              <select
                value={usedFilter}
                onChange={(e) => { setUsedFilter(e.target.value); setCurrentPage(1); }}
                className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="">All Tags</option>
                <option value="true">Used by Medications</option>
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
      ) : !tags.length ? (
        <EmptyState
          icon={<Tag className="h-12 w-12" />}
          message={debouncedSearch || hasActiveFilters ? "No tags found matching your criteria" : "No tags found"}
        />
      ) : (
        <>
          {/* Tags Grid */}
          <div className="relative">
            {isFetching && (
              <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10 rounded-xl">
                <LoadingSpinner size="md" />
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tags.map((tag) => (
                <div
                  key={tag.id}
                  className="bg-card rounded-xl border border-border p-4 hover:border-primary/30 transition-colors cursor-pointer"
                  onClick={() => setViewingTagId(tag.id)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <Tag className="h-4 w-4 text-primary shrink-0" />
                        <h3 className="font-semibold text-foreground truncate">{tag.label || tag.name}</h3>
                      </div>
                      <p className="text-xs font-mono text-muted-foreground mb-3">{tag.name}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        {tag.category && (
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${CATEGORY_COLORS[tag.category] || CATEGORY_COLORS.custom}`}>
                            {tag.category}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${tag.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {tag.is_active ? 'Active' : 'Inactive'}
                        </span>
                        {tag.medications?.length > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                            {tag.medications.length} med{tag.medications.length !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setViewingTagId(tag.id)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title="View & Manage Medications"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setEditingTag(tag)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTagData(tag)}
                        className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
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
                Showing <span className="font-medium text-foreground">{tags.length}</span> of{' '}
                <span className="font-medium text-foreground">{totalRecords}</span> tags
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  let pageNum = i + 1;
                  if (totalPages > 5) {
                    if (currentPage <= 3) pageNum = i + 1;
                    else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                    else pageNum = currentPage - 2 + i;
                  }
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`h-9 w-9 rounded-lg text-sm font-medium transition-all ${
                        currentPage === pageNum ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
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

      {/* Create/Edit Modal */}
      {(showCreateModal || editingTag) && (
        <TagFormModal
          tag={editingTag}
          onClose={() => { setShowCreateModal(false); setEditingTag(null); }}
          onSubmit={(data) => {
            if (editingTag) {
              updateTag({ id: editingTag.id, ...data }, {
                onSuccess: () => setEditingTag(null),
              });
            } else {
              createTag(data, {
                onSuccess: () => setShowCreateModal(false),
              });
            }
          }}
          isLoading={isCreating || isUpdating}
        />
      )}

      {/* Tag Detail Modal with Medications */}
      {viewingTagId && (
        <TagDetailModal
          tagId={viewingTagId}
          onClose={() => setViewingTagId(null)}
        />
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteTagData}
        onClose={() => setDeleteTagData(null)}
        onConfirm={handleDeleteTag}
        title="Delete Tag"
        message="Are you sure you want to delete this tag? This will remove it from all medications."
        itemName={deleteTagData?.label || deleteTagData?.name}
        isLoading={isDeleting}
      />
    </div>
  );
}

// Tag Form Modal Component
function TagFormModal({ tag, onClose, onSubmit, isLoading }) {
  const [formData, setFormData] = useState({
    name: tag?.name || '',
    label: tag?.label || '',
    category: tag?.category || 'goals',
    is_active: tag?.is_active ?? true,
  });
  const [medSearch, setMedSearch] = useState('');
  const [selectedMedIds, setSelectedMedIds] = useState(new Set(tag?.medications?.map(m => m.id) || []));

  const { data: medsResponse } = useMedications();
  const allMedications = medsResponse?.data || [];

  // Filter medications based on search
  const filteredMedications = useMemo(() => {
    if (!medSearch.trim()) return allMedications.slice(0, 10);
    const search = medSearch.toLowerCase();
    return allMedications
      .filter(med => med.name.toLowerCase().includes(search))
      .slice(0, 10);
  }, [allMedications, medSearch]);

  const isSelected = (medId) => selectedMedIds.has(medId);

  const toggleMedication = (medId) => {
    setSelectedMedIds(prev => {
      const next = new Set(prev);
      if (next.has(medId)) {
        next.delete(medId);
      } else {
        next.add(medId);
      }
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ...formData,
      name: formData.name.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
    };
    // Include medication_ids if any selected
    if (selectedMedIds.size > 0) {
      payload.medication_ids = Array.from(selectedMedIds);
    }
    onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Tag className="h-4 w-4 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">
              {tag ? 'Edit Tag' : 'Create Tag'}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Tag Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({
                ...prev,
                name: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_')
              }))}
              placeholder="e.g., weight_loss"
              required
              disabled={!!tag}
              className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {/* Label */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Display Label</label>
            <input
              type="text"
              value={formData.label}
              onChange={(e) => setFormData(prev => ({ ...prev, label: e.target.value }))}
              placeholder="e.g., Weight Loss"
              required
              className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Category</label>
            <div className="flex flex-wrap gap-2">
              {TAG_CATEGORIES.filter(c => c.value).map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, category: cat.value }))}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    formData.category === cat.value
                      ? 'bg-primary text-white'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Medications */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <Pill className="h-4 w-4 text-muted-foreground" />
              Attach Medications
              {selectedMedIds.size > 0 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                  {selectedMedIds.size} selected
                </span>
              )}
            </label>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                placeholder="Search medications..."
                className="w-full h-10 pl-10 pr-4 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Medications List */}
            <div className="border border-border rounded-xl max-h-[180px] overflow-y-auto">
              {filteredMedications.length > 0 ? (
                filteredMedications.map((med) => {
                  const selected = isSelected(med.id);
                  return (
                    <button
                      key={med.id}
                      type="button"
                      onClick={() => toggleMedication(med.id)}
                      className={`w-full flex items-center gap-3 p-2.5 text-left transition-colors border-b border-border last:border-b-0 ${
                        selected ? 'bg-primary/5' : 'hover:bg-muted/50'
                      }`}
                    >
                      <div className={`h-5 w-5 rounded border-2 flex items-center justify-center transition-colors shrink-0 ${
                        selected ? 'bg-primary border-primary' : 'border-border'
                      }`}>
                        {selected && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <div className="h-8 w-8 rounded-lg bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                        {med.image_url ? (
                          <img src={med.image_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <Pill className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">{med.name}</p>
                      </div>
                      {med.price > 0 && (
                        <span className="text-xs text-muted-foreground">${med.price}</span>
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="p-3 text-sm text-muted-foreground text-center">
                  {medSearch ? 'No medications found' : 'No medications available'}
                </p>
              )}
            </div>
          </div>

          {/* Status */}
          <label className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background cursor-pointer">
            <input
              type="checkbox"
              checked={formData.is_active}
              onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
              className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20"
            />
            <span className="text-sm text-foreground">Active</span>
          </label>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-border bg-muted/30 shrink-0">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isLoading || !formData.name || !formData.label}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {tag ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                {tag ? 'Update Tag' : 'Create Tag'}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// Tag Detail Modal - View Only
function TagDetailModal({ tagId, onClose }) {
  const { data: tagResponse, isLoading: isLoadingTag } = useRecommendationTag(tagId);

  const tag = tagResponse?.data;
  const attachedMedications = tag?.medications || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Tag className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {isLoadingTag ? 'Loading...' : (tag?.label || tag?.name)}
              </h3>
              {tag && (
                <p className="text-xs font-mono text-muted-foreground">{tag.name}</p>
              )}
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {isLoadingTag ? (
          <div className="flex items-center justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <>
            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Tag Info */}
              <div className="flex items-center gap-2 flex-wrap">
                {tag?.category && (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${CATEGORY_COLORS[tag.category] || CATEGORY_COLORS.custom}`}>
                    {tag.category}
                  </span>
                )}
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${tag?.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {tag?.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              {/* Medications Section */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  Attached Medications
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                    {attachedMedications.length}
                  </span>
                </h4>

                {/* Medications List */}
                {attachedMedications.length > 0 ? (
                  <div className="border border-border rounded-xl divide-y divide-border">
                    {attachedMedications.map((med) => (
                      <div
                        key={med.id}
                        className="flex items-center gap-3 p-3"
                      >
                        <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                          <Pill className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">{med.name}</p>
                        </div>
                        {med.price > 0 && (
                          <span className="text-sm font-medium text-foreground">${med.price}</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="border border-border rounded-xl p-6 text-center">
                    <Pill className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No medications attached</p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end p-4 border-t border-border bg-muted/30 shrink-0">
              <Button type="button" variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
