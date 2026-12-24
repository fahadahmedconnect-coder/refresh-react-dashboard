import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, Type, List, Plus, X, Calendar, ToggleLeft } from 'lucide-react';
import { usePaymentQuestions, useCreatePaymentQuestion, useUpdatePaymentQuestion } from './hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.question.trim()) {
    errors.question = 'Question is required';
  } else if (values.question.trim().length < 5) {
    errors.question = 'Question must be at least 5 characters';
  } else if (values.question.trim().length > 500) {
    errors.question = 'Question must be less than 500 characters';
  }

  // If not text input, options are required
  if (!values.has_text_input && values.options.filter(o => o.trim()).length === 0) {
    errors.options = 'At least one option is required when not using text input';
  }

  // If max_length is provided, validate it
  if (values.max_length !== null && values.max_length !== '') {
    const maxLen = parseInt(values.max_length);
    if (isNaN(maxLen) || maxLen < 1) {
      errors.max_length = 'Max length must be a positive number';
    }
  }

  return errors;
};

export default function PaymentQuestionFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    question: '',
    options: [''],
    allow_multiple: false,
    has_text_input: false,
    is_text_area: false,
    max_length: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Fetch questions to get the current question data
  const { data: response, isLoading: isFetching, error: fetchError } = usePaymentQuestions();
  const questionData = id ? response?.data?.find(q => q.id === parseInt(id)) : null;

  const { mutate: createQuestion, isPending: isCreating, error: createError } = useCreatePaymentQuestion();
  const { mutate: updateQuestion, isPending: isUpdating, error: updateError } = useUpdatePaymentQuestion();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (questionData && !isAddMode) {
      setFormData({
        question: questionData.question || '',
        options: questionData.options?.length > 0 ? questionData.options : [''],
        allow_multiple: Boolean(questionData.allow_multiple),
        has_text_input: Boolean(questionData.has_text_input),
        is_text_area: Boolean(questionData.is_text_area),
        max_length: questionData.max_length ?? '',
      });
    }
  }, [questionData, isAddMode]);

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleOptionChange = (index) => (e) => {
    const newOptions = [...formData.options];
    newOptions[index] = e.target.value;
    setFormData((prev) => ({ ...prev, options: newOptions }));
    if (errors.options) {
      setErrors((prev) => ({ ...prev, options: '' }));
    }
  };

  const addOption = () => {
    setFormData((prev) => ({ ...prev, options: [...prev.options, ''] }));
  };

  const removeOption = (index) => {
    if (formData.options.length <= 1) return;
    const newOptions = formData.options.filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, options: newOptions }));
  };

  const handleBlur = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldErrors = validateForm(formData);
    if (fieldErrors[field]) {
      setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({ question: true, options: true, max_length: true });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        question: formData.question.trim(),
        options: formData.has_text_input ? [] : formData.options.filter(o => o.trim()),
        allow_multiple: formData.allow_multiple,
        has_text_input: formData.has_text_input,
        is_text_area: formData.is_text_area,
        max_length: formData.max_length ? parseInt(formData.max_length) : null,
      };

      if (isEditMode && questionData) {
        updateQuestion({ id: questionData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/payment-questions');
          },
        });
      } else {
        createQuestion(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/payment-questions');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Payment Question';
      case 'view': return 'Question Details';
      default: return 'Add New Question';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the question information below';
      case 'view': return 'View question details';
      default: return 'Create a new payment question';
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isFetching && id) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (fetchError && id) {
    return <ErrorMessage message={fetchError.message} />;
  }

  if (id && !questionData && !isFetching) {
    return <ErrorMessage message="Question not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/payment-questions')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Payment Questions</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">
          {getPageTitle()}
        </h1>
        <p className="text-muted-foreground mt-1">
          {getPageSubtitle()}
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header with Icon */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 flex items-center gap-4 border-b border-border/50">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center">
            <CreditCard className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? 'Question Information' : 'Question Details'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${questionData?.id}` : 'Configure the question and its options'}
            </p>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* API Error */}
          {apiError && (
            <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
              <div className="h-5 w-5 rounded-full bg-destructive/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-destructive text-xs font-bold">!</span>
              </div>
              <p className="text-sm text-destructive">
                {apiError.response?.data?.message || 'An error occurred. Please try again.'}
              </p>
            </div>
          )}

          {/* Question Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Type className="h-4 w-4 text-muted-foreground" />
              Question
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{questionData?.question || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter the question"
                  value={formData.question}
                  onChange={handleChange('question')}
                  onBlur={handleBlur('question')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.question && errors.question ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.question && errors.question && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.question}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Question Type Toggles */}
          <div className="space-y-4">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <ToggleLeft className="h-4 w-4 text-muted-foreground" />
              Question Settings
            </label>

            {isViewMode ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-xs text-muted-foreground mb-1">Text Input</p>
                  <p className="text-sm text-foreground">{questionData?.has_text_input ? 'Yes' : 'No'}</p>
                </div>
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-xs text-muted-foreground mb-1">Text Area</p>
                  <p className="text-sm text-foreground">{questionData?.is_text_area ? 'Yes' : 'No'}</p>
                </div>
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-xs text-muted-foreground mb-1">Allow Multiple</p>
                  <p className="text-sm text-foreground">{questionData?.allow_multiple ? 'Yes' : 'No'}</p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex items-center gap-3 p-4 rounded-xl border border-border bg-background cursor-pointer hover:bg-muted/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={formData.has_text_input}
                    onChange={handleChange('has_text_input')}
                    disabled={isPending}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">Text Input</p>
                    <p className="text-xs text-muted-foreground">Allow free text response</p>
                  </div>
                </label>

                <label className={`flex items-center gap-3 p-4 rounded-xl border border-border bg-background cursor-pointer hover:bg-muted/30 transition-colors ${!formData.has_text_input ? 'opacity-50' : ''}`}>
                  <input
                    type="checkbox"
                    checked={formData.is_text_area}
                    onChange={handleChange('is_text_area')}
                    disabled={isPending || !formData.has_text_input}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">Text Area</p>
                    <p className="text-xs text-muted-foreground">Multi-line text input</p>
                  </div>
                </label>

                <label className={`flex items-center gap-3 p-4 rounded-xl border border-border bg-background cursor-pointer hover:bg-muted/30 transition-colors ${formData.has_text_input ? 'opacity-50' : ''}`}>
                  <input
                    type="checkbox"
                    checked={formData.allow_multiple}
                    onChange={handleChange('allow_multiple')}
                    disabled={isPending || formData.has_text_input}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-primary/20"
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">Allow Multiple</p>
                    <p className="text-xs text-muted-foreground">Select multiple options</p>
                  </div>
                </label>
              </div>
            )}
          </div>

          {/* Max Length (for text input) */}
          {(isViewMode ? questionData?.has_text_input : formData.has_text_input) && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Type className="h-4 w-4 text-muted-foreground" />
                Max Length (optional)
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{questionData?.max_length ?? 'No limit'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="number"
                    placeholder="Leave empty for no limit"
                    value={formData.max_length}
                    onChange={handleChange('max_length')}
                    onBlur={handleBlur('max_length')}
                    disabled={isPending}
                    min="1"
                    className={`w-full sm:w-48 rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.max_length && errors.max_length ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.max_length && errors.max_length && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.max_length}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* Options Field (only show if not text input) */}
          {(isViewMode ? !questionData?.has_text_input : !formData.has_text_input) && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <List className="h-4 w-4 text-muted-foreground" />
                Options
              </label>
              {isViewMode ? (
                <div className="space-y-2">
                  {questionData?.options?.map((option, index) => (
                    <div key={index} className="bg-muted/30 rounded-xl px-4 py-3 flex items-center gap-3">
                      <span className="h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center justify-center">
                        {index + 1}
                      </span>
                      <p className="text-sm text-foreground">{option}</p>
                    </div>
                  ))}
                  {(!questionData?.options || questionData.options.length === 0) && (
                    <p className="text-sm text-muted-foreground">No options defined</p>
                  )}
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {formData.options.map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <span className="h-8 w-8 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <input
                          type="text"
                          placeholder={`Option ${index + 1}`}
                          value={option}
                          onChange={handleOptionChange(index)}
                          disabled={isPending}
                          className="flex-1 rounded-xl border border-border bg-background h-10 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                        />
                        {formData.options.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeOption(index)}
                            disabled={isPending}
                            className="h-10 w-10 rounded-xl border border-border text-muted-foreground hover:text-destructive hover:border-destructive/50 hover:bg-destructive/5 transition-colors disabled:opacity-50"
                          >
                            <X className="h-4 w-4 mx-auto" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={addOption}
                    disabled={isPending}
                    className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    Add Option
                  </button>
                  {touched.options && errors.options && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.options}
                    </p>
                  )}
                </>
              )}
            </div>
          )}

          {/* View Mode: Timestamps */}
          {isViewMode && questionData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Created At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(questionData.createdAt)}
                </p>
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Updated At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(questionData.updatedAt)}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/payment-questions')}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            {isViewMode ? 'Back to List' : 'Cancel'}
          </button>
          {!isViewMode && (
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isPending}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
            >
              {isPending
                ? (isEditMode ? 'Saving...' : 'Creating...')
                : (isEditMode ? 'Save Changes' : 'Create Question')
              }
            </button>
          )}
          {isViewMode && (
            <button
              type="button"
              onClick={() => navigate(`/payment-questions/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Question
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
