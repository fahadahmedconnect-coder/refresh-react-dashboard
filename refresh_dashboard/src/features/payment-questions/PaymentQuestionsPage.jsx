import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard, Plus, Search, X, Eye, Pencil, Trash2, Calendar, CheckSquare, Type, List } from 'lucide-react';
import { usePaymentQuestions, useDeletePaymentQuestion } from './hooks';
import { useDebounce } from '@/shared/hooks';
import { Button, Table, TableActions, TableActionButton, DeleteConfirmModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage, EmptyState } from '@/shared/components/feedback';

export default function PaymentQuestionsPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteQuestionData, setDeleteQuestionData] = useState(null);
  const debouncedSearch = useDebounce(searchQuery, 500);

  const { data: response, isLoading, isFetching, error } = usePaymentQuestions({
    ...(debouncedSearch && { search: debouncedSearch }),
  });
  const { mutate: deleteQuestion, isPending: isDeleting } = useDeletePaymentQuestion();

  const questions = response?.data || [];

  const handleDeleteQuestion = () => {
    if (!deleteQuestionData) return;
    deleteQuestion(deleteQuestionData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setDeleteQuestionData(null);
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

  // Get question type badge
  const getQuestionType = (row) => {
    if (row.has_text_input) {
      return row.is_text_area ? 'Text Area' : 'Text Input';
    }
    if (row.options?.length > 0) {
      return row.allow_multiple ? 'Multiple Choice' : 'Single Choice';
    }
    return 'Unknown';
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
      key: 'question',
      header: 'Question',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <CreditCard className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-foreground truncate max-w-sm">{row.question}</p>
            <p className="text-xs text-muted-foreground">
              {row.options?.length > 0 ? `${row.options.length} options` : 'Text input'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      className: 'w-36',
      render: (row) => {
        const type = getQuestionType(row);
        const isText = row.has_text_input;
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
            isText
              ? 'bg-blue-100 text-blue-700'
              : row.allow_multiple
                ? 'bg-purple-100 text-purple-700'
                : 'bg-green-100 text-green-700'
          }`}>
            {isText ? <Type className="h-3 w-3" /> : row.allow_multiple ? <CheckSquare className="h-3 w-3" /> : <List className="h-3 w-3" />}
            {type}
          </span>
        );
      },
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
      className: 'w-32',
      render: (row) => (
        <TableActions>
          <TableActionButton
            onClick={() => navigate(`/payment-questions/${row.id}`)}
            title="View"
          >
            <Eye className="h-4 w-4" />
          </TableActionButton>
          <TableActionButton
            onClick={() => navigate(`/payment-questions/${row.id}?mode=edit`)}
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

  // Only show full page error if there's an error and no data
  if (error && !questions.length) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Payment Questions</h1>
          <p className="text-muted-foreground">
            Manage payment questionnaire questions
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
          <Button onClick={() => navigate('/payment-questions/add')} className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Add Question
          </Button>
        </div>
      </div>

      {/* Loading State - Initial Load Only */}
      {isLoading ? (
        <div className="flex h-[50vh] items-center justify-center">
          <LoadingSpinner size="lg" />
        </div>
      ) : !questions.length ? (
        /* Empty State */
        <EmptyState
          icon={<CreditCard className="h-12 w-12" />}
          message={debouncedSearch ? `No questions found for "${debouncedSearch}"` : "No payment questions found"}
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
              onRowClick={(row) => navigate(`/payment-questions/${row.id}`)}
            />
          </div>

          {/* Count */}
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
        message="Are you sure you want to delete this payment question?"
        itemName={deleteQuestionData?.question}
        isLoading={isDeleting}
      />
    </div>
  );
}
