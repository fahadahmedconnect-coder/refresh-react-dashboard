import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Save, GripVertical, CheckCircle, ListChecks, FileText, MessageSquare, Pill, HelpCircle, AlertCircle } from 'lucide-react';
import { useMedications } from './hooks';
import { useMedicationQuestions, useBulkCreateMedicationQuestions, useBulkUpdateMedicationQuestions, useDeleteMedicationQuestion } from '@/features/medication-questions/hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Input type options
const INPUT_TYPE_OPTIONS = [
  { value: 10, label: 'Text', icon: FileText },
  { value: 20, label: 'Single Select', icon: CheckCircle },
  { value: 30, label: 'Multi Select', icon: ListChecks },
];

// Helper to generate value from label
const generateValue = (label) => {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 50);
};

// Empty question template
const createEmptyQuestion = (sortOrder = 1) => ({
  tempId: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  question: '',
  input_type: 20,
  is_required: 1,
  options: [],
  sort_order: sortOrder,
  isNew: true,
  isModified: false,
});

// Empty option template
const createEmptyOption = () => ({
  label: '',
  value: '',
  allows_text: false,
});

export default function MedicationQuestionsManagerPage() {
  const navigate = useNavigate();
  const { id: medicationId } = useParams();

  // Questions state
  const [questions, setQuestions] = useState([]);
  const [deletedQuestionIds, setDeletedQuestionIds] = useState([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  const [saveError, setSaveError] = useState(null);

  // Fetch medication details by ID
  const { data: medicationsResponse, isLoading: isFetchingMedications } = useMedications(medicationId ? { id: medicationId } : {});
  const medication = medicationId ? (Array.isArray(medicationsResponse?.data) ? medicationsResponse?.data?.[0] : medicationsResponse?.data) : null;

  // Fetch existing questions for this medication
  const { data: questionsResponse, isLoading: isFetchingQuestions, refetch: refetchQuestions } = useMedicationQuestions({ medication_id: medicationId });

  // Mutations
  const { mutateAsync: bulkCreate, isPending: isCreating } = useBulkCreateMedicationQuestions();
  const { mutateAsync: bulkUpdate, isPending: isUpdating } = useBulkUpdateMedicationQuestions();
  const { mutateAsync: deleteQuestion, isPending: isDeleting } = useDeleteMedicationQuestion();

  const isSaving = isCreating || isUpdating || isDeleting;

  // Populate questions from API response
  useEffect(() => {
    if (questionsResponse?.data) {
      const existingQuestions = questionsResponse.data.map(q => ({
        ...q,
        isNew: false,
        isModified: false,
      }));
      setQuestions(existingQuestions);
    }
  }, [questionsResponse]);

  // Mark changes
  const markAsModified = (questionIndex) => {
    setQuestions(prev => {
      const updated = [...prev];
      if (!updated[questionIndex].isNew) {
        updated[questionIndex] = { ...updated[questionIndex], isModified: true };
      }
      return updated;
    });
    setHasChanges(true);
  };

  // Add new question
  const addQuestion = () => {
    const maxSortOrder = questions.reduce((max, q) => Math.max(max, q.sort_order || 0), 0);
    const newQuestion = createEmptyQuestion(maxSortOrder + 1);
    setQuestions(prev => [...prev, newQuestion]);
    setExpandedQuestion(questions.length);
    setHasChanges(true);
  };

  // Remove question
  const removeQuestion = (index) => {
    const question = questions[index];
    if (question.id && !question.isNew) {
      setDeletedQuestionIds(prev => [...prev, question.id]);
    }
    setQuestions(prev => prev.filter((_, i) => i !== index));
    if (expandedQuestion === index) {
      setExpandedQuestion(null);
    } else if (expandedQuestion > index) {
      setExpandedQuestion(expandedQuestion - 1);
    }
    setHasChanges(true);
  };

  // Update question field
  const updateQuestion = (index, field, value) => {
    setQuestions(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    markAsModified(index);
  };

  // Add option to question
  const addOption = (questionIndex) => {
    setQuestions(prev => {
      const updated = [...prev];
      updated[questionIndex] = {
        ...updated[questionIndex],
        options: [...updated[questionIndex].options, createEmptyOption()],
      };
      return updated;
    });
    markAsModified(questionIndex);
  };

  // Update option
  const updateOption = (questionIndex, optionIndex, field, value) => {
    setQuestions(prev => {
      const updated = [...prev];
      const newOptions = [...updated[questionIndex].options];
      newOptions[optionIndex] = { ...newOptions[optionIndex], [field]: value };
      if (field === 'label') {
        newOptions[optionIndex].value = generateValue(value);
      }
      updated[questionIndex] = { ...updated[questionIndex], options: newOptions };
      return updated;
    });
    markAsModified(questionIndex);
  };

  // Remove option
  const removeOption = (questionIndex, optionIndex) => {
    setQuestions(prev => {
      const updated = [...prev];
      updated[questionIndex] = {
        ...updated[questionIndex],
        options: updated[questionIndex].options.filter((_, i) => i !== optionIndex),
      };
      return updated;
    });
    markAsModified(questionIndex);
  };

  // Validate questions
  const validateQuestions = () => {
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question.trim()) {
        return `Question ${i + 1}: Question text is required`;
      }
      if (q.input_type !== 10 && q.options.length === 0) {
        return `Question ${i + 1}: At least one option is required for select types`;
      }
      if (q.input_type !== 10) {
        for (let j = 0; j < q.options.length; j++) {
          if (!q.options[j].label.trim()) {
            return `Question ${i + 1}, Option ${j + 1}: Label is required`;
          }
        }
      }
    }
    return null;
  };

  // Save all changes
  const handleSave = async () => {
    const validationError = validateQuestions();
    if (validationError) {
      setSaveError(validationError);
      return;
    }

    setSaveError(null);

    try {
      // Delete removed questions
      for (const id of deletedQuestionIds) {
        await deleteQuestion(id);
      }

      // Separate new and modified questions
      const newQuestions = questions.filter(q => q.isNew);
      const modifiedQuestions = questions.filter(q => !q.isNew && q.isModified);

      // Bulk create new questions
      if (newQuestions.length > 0) {
        const payload = newQuestions.map(q => ({
          medication_id: parseInt(medicationId),
          question: q.question.trim(),
          input_type: q.input_type,
          is_required: q.is_required ? 1 : 0,
          sort_order: q.sort_order || 1,
          options: q.input_type === 10 ? [] : q.options.map(opt => ({
            label: opt.label.trim(),
            value: opt.value || generateValue(opt.label),
            allows_text: opt.allows_text,
          })),
        }));
        await bulkCreate(payload);
      }

      // Bulk update modified questions
      if (modifiedQuestions.length > 0) {
        const payload = modifiedQuestions.map(q => ({
          id: q.id,
          medication_id: parseInt(medicationId),
          question: q.question.trim(),
          input_type: q.input_type,
          is_required: q.is_required ? 1 : 0,
          sort_order: q.sort_order || 1,
          options: q.input_type === 10 ? [] : q.options.map(opt => ({
            label: opt.label.trim(),
            value: opt.value || generateValue(opt.label),
            allows_text: opt.allows_text,
          })),
        }));
        await bulkUpdate(payload);
      }

      // Refresh and reset state
      await refetchQuestions();
      setDeletedQuestionIds([]);
      setHasChanges(false);
    } catch (error) {
      setSaveError(error.response?.data?.message || 'Failed to save changes');
    }
  };

  // Loading state
  if (isFetchingMedications || isFetchingQuestions) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Medication not found
  if (!medication) {
    return <ErrorMessage message="Medication not found" />;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/medications/${medicationId}`)}
            className="h-10 w-10 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Manage Questions</h1>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Pill className="h-4 w-4" />
              <span>{medication.name}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={addQuestion}
            disabled={isSaving}
            className="flex items-center gap-2 h-10 px-4 rounded-xl bg-primary/10 text-primary font-medium hover:bg-primary/20 transition-colors disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Add Question
          </button>
          {hasChanges && (
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <LoadingSpinner size="sm" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {saveError && (
        <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-destructive">{saveError}</p>
        </div>
      )}

      {/* Questions List */}
      {questions.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <HelpCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
          <h3 className="text-lg font-medium text-foreground mb-2">No Questions Yet</h3>
          <p className="text-muted-foreground mb-4">
            Add questions that patients will answer when ordering this medication.
          </p>
          <button
            onClick={addQuestion}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add First Question
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((question, qIndex) => (
            <div
              key={question.id || question.tempId}
              className={`bg-card rounded-2xl border overflow-hidden transition-all ${
                question.isNew
                  ? 'border-green-300 bg-green-50/30'
                  : question.isModified
                    ? 'border-amber-300 bg-amber-50/30'
                    : 'border-border'
              }`}
            >
              {/* Question Header */}
              <div
                className="p-4 flex items-start gap-4 cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => setExpandedQuestion(expandedQuestion === qIndex ? null : qIndex)}
              >
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-muted text-muted-foreground shrink-0">
                  <GripVertical className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium text-muted-foreground">
                      Question {qIndex + 1}
                    </span>
                    {question.isNew && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        New
                      </span>
                    )}
                    {!question.isNew && question.isModified && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">
                        Modified
                      </span>
                    )}
                  </div>
                  <p className="text-foreground font-medium truncate">
                    {question.question || 'Untitled question'}
                  </p>
                  <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      {(() => {
                        const type = INPUT_TYPE_OPTIONS.find(t => t.value === question.input_type);
                        const Icon = type?.icon || FileText;
                        return (
                          <>
                            <Icon className="h-3.5 w-3.5" />
                            {type?.label || 'Unknown'}
                          </>
                        );
                      })()}
                    </span>
                    {question.input_type !== 10 && (
                      <span>{question.options.length} option{question.options.length !== 1 ? 's' : ''}</span>
                    )}
                    {question.is_required ? (
                      <span className="text-amber-600">Required</span>
                    ) : (
                      <span>Optional</span>
                    )}
                    <span className="text-xs bg-muted px-1.5 py-0.5 rounded">#{question.sort_order || 1}</span>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeQuestion(qIndex);
                  }}
                  disabled={isSaving}
                  className="h-10 w-10 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* Expanded Content */}
              {expandedQuestion === qIndex && (
                <div className="border-t border-border p-6 space-y-6">
                  {/* Question Text and Sort Order */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-3">
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Question Text <span className="text-destructive">*</span>
                      </label>
                      <textarea
                        value={question.question}
                        onChange={(e) => updateQuestion(qIndex, 'question', e.target.value)}
                        disabled={isSaving}
                        rows={2}
                        className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed resize-none"
                        placeholder="Enter the question text..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Sort Order
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={question.sort_order || 1}
                        onChange={(e) => updateQuestion(qIndex, 'sort_order', parseInt(e.target.value) || 1)}
                        disabled={isSaving}
                        className="w-full h-[82px] px-4 rounded-xl border border-border bg-background text-foreground text-center text-lg font-medium placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        placeholder="1"
                      />
                    </div>
                  </div>

                  {/* Input Type */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Input Type
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {INPUT_TYPE_OPTIONS.map((type) => {
                        const Icon = type.icon;
                        const isSelected = question.input_type === type.value;
                        return (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() => {
                              updateQuestion(qIndex, 'input_type', type.value);
                              if (type.value === 10) {
                                updateQuestion(qIndex, 'options', []);
                              }
                            }}
                            disabled={isSaving}
                            className={`flex items-center gap-2 h-10 px-4 rounded-xl border-2 transition-all disabled:cursor-not-allowed ${
                              isSelected
                                ? 'border-primary bg-primary/5 text-primary'
                                : 'border-border hover:border-primary/50 text-foreground'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                            <span className="font-medium">{type.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Required Toggle */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-muted/30">
                    <div>
                      <p className="font-medium text-foreground">Required Question</p>
                      <p className="text-sm text-muted-foreground">Users must answer this question</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateQuestion(qIndex, 'is_required', question.is_required ? 0 : 1)}
                      disabled={isSaving}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:cursor-not-allowed ${
                        question.is_required ? 'bg-primary' : 'bg-muted-foreground/30'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          question.is_required ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Options (for select types) */}
                  {question.input_type !== 10 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-sm font-medium text-foreground">
                          Answer Options <span className="text-destructive">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => addOption(qIndex)}
                          disabled={isSaving}
                          className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors disabled:opacity-60"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Option
                        </button>
                      </div>

                      {question.options.length === 0 ? (
                        <div className="text-center py-6 text-muted-foreground border border-dashed border-border rounded-xl">
                          <p className="text-sm">No options added yet</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {question.options.map((option, oIndex) => (
                            <div
                              key={oIndex}
                              className="flex items-start gap-3 p-3 rounded-xl border border-border bg-muted/30"
                            >
                              <div className="flex-1 space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <input
                                    type="text"
                                    value={option.label}
                                    onChange={(e) => updateOption(qIndex, oIndex, 'label', e.target.value)}
                                    disabled={isSaving}
                                    className="w-full h-9 px-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed text-sm"
                                    placeholder="Option label..."
                                  />
                                  <input
                                    type="text"
                                    value={option.value}
                                    onChange={(e) => updateOption(qIndex, oIndex, 'value', e.target.value)}
                                    disabled={isSaving}
                                    className="w-full h-9 px-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed text-sm font-mono"
                                    placeholder="Auto-generated value..."
                                  />
                                </div>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <MessageSquare className="h-3.5 w-3.5" />
                                  <span>Allow text input</span>
                                  <button
                                    type="button"
                                    onClick={() => updateOption(qIndex, oIndex, 'allows_text', !option.allows_text)}
                                    disabled={isSaving}
                                    className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors disabled:cursor-not-allowed ${
                                      option.allows_text ? 'bg-primary' : 'bg-muted-foreground/30'
                                    }`}
                                  >
                                    <span
                                      className={`inline-block h-2.5 w-2.5 transform rounded-full bg-white transition-transform ${
                                        option.allows_text ? 'translate-x-3.5' : 'translate-x-0.5'
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeOption(qIndex, oIndex)}
                                disabled={isSaving}
                                className="h-9 w-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-60"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Unsaved Changes Warning */}
      {hasChanges && (
        <div className="fixed bottom-6 right-6 p-4 rounded-xl bg-amber-50 border border-amber-200 shadow-lg flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600" />
          <span className="text-sm font-medium text-amber-800">You have unsaved changes</span>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="ml-2 h-8 px-3 rounded-lg bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 transition-colors disabled:opacity-60"
          >
            {isSaving ? 'Saving...' : 'Save Now'}
          </button>
        </div>
      )}
    </div>
  );
}
