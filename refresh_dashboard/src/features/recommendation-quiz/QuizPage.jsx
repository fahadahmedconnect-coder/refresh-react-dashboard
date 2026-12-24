import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, Plus, Search, X, Eye, Pencil, Trash2, CheckCircle, XCircle, GripVertical, ListChecks, CircleDot } from 'lucide-react';
import { useQuizQuestions, useDeleteQuizQuestion } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

// Input type labels
const INPUT_TYPE_LABELS = {
  10: 'Text Input',
  20: 'Single Select',
  30: 'Multi Select',
};

const INPUT_TYPE_ICONS = {
  10: HelpCircle,
  20: CircleDot,
  30: ListChecks,
};

export default function QuizPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(null);
  const [deleteQuestionData, setDeleteQuestionData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = useQuizQuestions({
    ...(debouncedSearch && { search: debouncedSearch }),
    ...(statusFilter !== null && { is_active: statusFilter }),
  });
  const { mutate: deleteQuestion, isPending: isDeleting } = useDeleteQuizQuestion();

  const questions = response?.data || [];

  const handleDeleteQuestion = () => {
    if (!deleteQuestionData) return;
    deleteQuestion(deleteQuestionData.id, {
      onSuccess: () => {
        setDeleteQuestionData(null);
      },
    });
  };

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const clearSearch = () => {
    setSearchQuery('');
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
      key: 'order',
      header: '',
      className: 'w-12',
      render: (row) => (
        <div className="flex items-center justify-center">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>
      ),
    },
    {
      key: 'sort_order',
      header: '#',
      className: 'w-16',
      render: (row) => (
        <span className="text-foreground font-mono text-sm font-medium">{row.sort_order}</span>
      ),
    },
    {
      key: 'question',
      header: 'Question',
      render: (row) => {
        const Icon = INPUT_TYPE_ICONS[row.input_type] || HelpCircle;
        return (
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="font-medium text-foreground truncate">{truncateText(row.question, 60)}</p>
              <p className="text-xs text-muted-foreground">
                {row.options?.length || 0} options
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: 'input_type',
      header: 'Type',
      className: 'w-32',
      render: (row) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
          {INPUT_TYPE_LABELS[row.input_type] || 'Unknown'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-28',
      render: (row) => (
        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
          row.is_active
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-700'
        }`}>
          {row.is_active ? <CheckCircle className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
          {row.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/recommendation-quiz/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => navigate(`/recommendation-quiz/${row.id}?mode=edit`)}
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => setDeleteQuestionData(row)}
            variant="destructive"
            title="Delete"
          >
            <Trash2 className="h-4 w-4" />
          </TableActionButton>
        </TableActions>
      ),
    },
  ], [navigate]);

  if (error && !questions.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Recommendation Quiz</h1>
          <p className="text-muted-foreground">
            Manage quiz questions for medication recommendations
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search questions..."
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
          <Button onClick={() => navigate('/recommendation-quiz/add')} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Add Question
          </Button>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-4">
        <button
          onClick={() => setStatusFilter(null)}
          className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
            statusFilter === null
              ? 'bg-primary text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setStatusFilter(true)}
          className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
            statusFilter === true
              ? 'bg-primary text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <CheckCircle className="h-4 w-4" />
          Active
        </button>
        <button
          onClick={() => setStatusFilter(false)}
          className={`flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium transition-all ${
            statusFilter === false
              ? 'bg-primary text-white shadow-sm'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <XCircle className="h-4 w-4" />
          Inactive
        </button>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !questions.length ? (
        <EmptyState
          icon={<HelpCircle className="h-12 w-12" />}
          message={
            statusFilter !== null
              ? `No ${statusFilter ? 'active' : 'inactive'} questions found`
              : debouncedSearch
              ? `No questions found for "${debouncedSearch}"`
              : 'No quiz questions found'
          }
        />
      ) : (
        <>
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
              onRowClick={(row) => navigate(`/recommendation-quiz/${row.id}`)}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{questions.length}</span> questions
            </p>
          </div>
        </>
      )}

      {/* Delete Confirm Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteQuestionData}
        onClose={() => setDeleteQuestionData(null)}
        onConfirm={handleDeleteQuestion}
        title="Delete Question"
        message="Are you sure you want to delete this quiz question?"
        itemName={deleteQuestionData?.question}
        isLoading={isDeleting}
      />
    </div>
  );
}
