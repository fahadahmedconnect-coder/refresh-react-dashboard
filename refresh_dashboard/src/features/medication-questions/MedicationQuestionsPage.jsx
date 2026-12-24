import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, ChevronLeft, ChevronRight, Plus, Eye, Trash2, Search, X, FileText, CheckCircle, ListChecks, CheckSquare, Pill, ChevronDown, Filter } from 'lucide-react';
import { useMedicationQuestions, useDeleteMedicationQuestion } from './hooks';
import { useMedications } from '@/features/medications/hooks';
import { useDebounce } from '@/shared/hooks';
import { Table, TableActions, TableActionButton, TableBadge, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Input type mapping
const INPUT_TYPES = {
  10: { label: 'Text', icon: FileText, color: 'default' },
  20: { label: 'Single Select', icon: CheckCircle, color: 'primary' },
  30: { label: 'Multi Select', icon: ListChecks, color: 'secondary' },
};

export default function MedicationQuestionsPage() {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteQuestion, setDeleteQuestion] = useState(null);
  const [selectedMedicationId, setSelectedMedicationId] = useState(null);
  const [medicationDropdownOpen, setMedicationDropdownOpen] = useState(false);
  const [medicationSearch, setMedicationSearch] = useState('');
  const medicationDropdownRef = useRef(null);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const perPage = 20;

  const { data: response, isLoading, isFetching, error } = useMedicationQuestions({
    page: currentPage,
    per_page: perPage,
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(selectedMedicationId && { medication_id: selectedMedicationId }),
  });
  const { mutate: deleteMedicationQuestion, isPending: isDeleting } = useDeleteMedicationQuestion();

  // Fetch medications to show program names
  const { data: medicationsResponse } = useMedications();
  const medications = medicationsResponse?.data || [];

  const medicationsMap = useMemo(() => {
    const map = {};
    medications.forEach(m => {
      map[m.id] = m;
    });
    return map;
  }, [medications]);

  // Selected medication for filter
  const selectedMedication = selectedMedicationId ? medicationsMap[selectedMedicationId] : null;

  // Filter medications for dropdown search
  const filteredMedications = useMemo(() => {
    return medications
      .filter(m => {
        if (!medicationSearch.trim()) return true;
        return m.name.toLowerCase().includes(medicationSearch.toLowerCase());
      })
      .slice(0, 8);
  }, [medications, medicationSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicationDropdownRef.current && !medicationDropdownRef.current.contains(e.target)) {
        setMedicationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const questions = response?.data || [];
  const pagination = response?.links || {};

  const handleDelete = () => {
    if (!deleteQuestion) return;
    deleteMedicationQuestion(deleteQuestion.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteQuestion(null);
        }
      },
    });
  };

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

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  const clearSearch = () => {
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handleMedicationSelect = (medicationId) => {
    setSelectedMedicationId(medicationId);
    setMedicationDropdownOpen(false);
    setMedicationSearch('');
    setCurrentPage(1);
  };

  const clearMedicationFilter = () => {
    setSelectedMedicationId(null);
    setCurrentPage(1);
  };

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Get input type info
  const getInputTypeInfo = (type) => {
    return INPUT_TYPES[type] || INPUT_TYPES[10];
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
      key: 'question',
      header: 'Question',
      className: 'max-w-sm',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-foreground truncate max-w-sm" title={row.question}>
            {row.question}
          </p>
          {row.options && row.options.length > 0 && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {row.options.length} option{row.options.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'program',
      header: 'Program',
      className: 'w-44',
      render: (row) => {
        const medication = medicationsMap[row.medication_id];
        if (!medication) {
          return <span className="text-muted-foreground text-sm">—</span>;
        }
        return (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
              {medication.image_url ? (
                <img src={medication.image_url} alt={medication.name} className="h-full w-full object-cover" />
              ) : (
                <Pill className="h-4 w-4 text-primary" />
              )}
            </div>
            <span className="text-sm text-foreground truncate" title={medication.name}>
              {medication.name}
            </span>
          </div>
        );
      },
    },
    {
      key: 'input_type',
      header: 'Type',
      className: 'w-36',
      render: (row) => {
        const typeInfo = getInputTypeInfo(row.input_type);
        const Icon = typeInfo.icon;
        return (
          <div className="flex items-center gap-1.5">
            <Icon className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-foreground">{typeInfo.label}</span>
          </div>
        );
      },
    },
    {
      key: 'is_required',
      header: 'Required',
      className: 'w-28',
      render: (row) => (
        <TableBadge variant={row.is_required ? 'success' : 'secondary'}>
          {row.is_required ? (
            <span className="flex items-center gap-1">
              <CheckSquare className="h-3 w-3" />
              Yes
            </span>
          ) : (
            'No'
          )}
        </TableBadge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      className: 'w-36',
      render: (row) => (
        <span className="text-sm text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-24',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/medication-questions/${row.id}`)}
            title="View/Edit"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeleteQuestion(row)}
            variant="destructive"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate, medicationsMap]);

  // Only show full page error if there's an error and no data
  if (error && !questions.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Medication Questions</h1>
          <p className="text-muted-foreground">
            Manage questionnaire questions for medications
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Medication Filter Dropdown */}
          <div className="relative" ref={medicationDropdownRef}>
            <button
              onClick={() => setMedicationDropdownOpen(!medicationDropdownOpen)}
              className={`w-full sm:w-48 h-10 px-3 rounded-xl border bg-background flex items-center justify-between gap-2 text-sm transition-all hover:border-primary ${
                selectedMedicationId ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {selectedMedication ? (
                  <>
                    <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                      {selectedMedication.image_url ? (
                        <img src={selectedMedication.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Pill className="h-3 w-3 text-primary" />
                      )}
                    </div>
                    <span className="truncate text-foreground">{selectedMedication.name}</span>
                  </>
                ) : (
                  <>
                    <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">All Programs</span>
                  </>
                )}
              </div>
              <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${medicationDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {medicationDropdownOpen && (
              <div className="absolute z-20 w-full sm:w-64 mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden">
                {/* Search */}
                <div className="p-2 border-b border-border">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={medicationSearch}
                      onChange={(e) => setMedicationSearch(e.target.value)}
                      placeholder="Search programs..."
                      className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
                {/* All Programs Option */}
                <button
                  onClick={() => handleMedicationSelect(null)}
                  className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-muted text-left transition-colors ${
                    !selectedMedicationId ? 'bg-primary/5' : ''
                  }`}
                >
                  <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <span className="text-sm font-medium text-foreground">All Programs</span>
                  {!selectedMedicationId && (
                    <CheckCircle className="h-4 w-4 text-primary ml-auto" />
                  )}
                </button>
                {/* Medications List */}
                <div className="max-h-[240px] overflow-y-auto border-t border-border">
                  {filteredMedications.length > 0 ? (
                    filteredMedications.map((med) => (
                      <button
                        key={med.id}
                        onClick={() => handleMedicationSelect(med.id)}
                        className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-muted text-left transition-colors ${
                          selectedMedicationId === med.id ? 'bg-primary/5' : ''
                        }`}
                      >
                        <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                          {med.image_url ? (
                            <img src={med.image_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <Pill className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{med.name}</p>
                        </div>
                        {selectedMedicationId === med.id && (
                          <CheckCircle className="h-4 w-4 text-primary shrink-0" />
                        )}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-3 text-sm text-muted-foreground">
                      No programs found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search questions..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="w-full sm:w-72 h-10 pl-10 pr-10 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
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
          <button
            onClick={() => navigate('/medication-questions/add')}
            className="w-full sm:w-auto flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Question
          </button>
        </div>
      </div>

      {/* Stats & Active Filter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <HelpCircle className="h-4 w-4" />
          <span>{pagination.total_records || questions.length} questions</span>
          {selectedMedication && (
            <span className="text-foreground">
              in <span className="font-medium">{selectedMedication.name}</span>
            </span>
          )}
        </div>
        {selectedMedicationId && (
          <button
            onClick={clearMedicationFilter}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-3.5 w-3.5" />
            Clear filter
          </button>
        )}
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !questions.length ? (
        /* Empty State */
        <EmptyState
          icon={<HelpCircle className="h-12 w-12" />}
          message={
            debouncedSearch
              ? `No questions found for "${debouncedSearch}"`
              : selectedMedication
                ? `No questions found for "${selectedMedication.name}"`
                : "No questions found"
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
              data={questions}
              keyField="id"
              onRowClick={(row) => navigate(`/medication-questions/${row.id}`)}
              currentPage={currentPage}
              perPage={perPage}
            />
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{questions.length}</span> of{' '}
              <span className="font-medium text-foreground">{pagination.total_records || questions.length}</span> questions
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

      {/* Delete Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteQuestion}
        onClose={() => setDeleteQuestion(null)}
        onConfirm={handleDelete}
        title="Delete Question"
        message="Are you sure you want to delete this question? This action cannot be undone."
        itemName={deleteQuestion?.question?.substring(0, 50) + (deleteQuestion?.question?.length > 50 ? '...' : '')}
        isLoading={isDeleting}
      />
    </div>
  );
}
