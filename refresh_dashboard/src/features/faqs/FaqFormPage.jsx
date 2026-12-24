import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, HelpCircle, Type, FileText, Calendar } from 'lucide-react';
import { useFaqs, useCreateFaq, useUpdateFaq } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Question is required';
  } else if (values.title.trim().length < 5) {
    errors.title = 'Question must be at least 5 characters';
  } else if (values.title.trim().length > 200) {
    errors.title = 'Question must be less than 200 characters';
  }

  if (!values.content.trim()) {
    errors.content = 'Answer is required';
  } else if (values.content.trim().length < 10) {
    errors.content = 'Answer must be at least 10 characters';
  }

  return errors;
};

export default function FaqFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnlyRole = isProvider || isStaff;

  // Force view mode for providers and staff, redirect if trying to add
  const requestedMode = searchParams.get('mode') || (id ? 'view' : 'add');
  const mode = isViewOnlyRole ? 'view' : requestedMode;

  // Redirect providers/staff away from add page
  if (isViewOnlyRole && !id) {
    navigate('/faqs');
    return null;
  }

  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    title: '',
    content: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Fetch FAQs to get the current FAQ data
  const { data: response, isLoading: isFetching, error: fetchError } = useFaqs();
  const faqData = id ? response?.data?.find(f => f.id === parseInt(id)) : null;

  const { mutate: createFaq, isPending: isCreating, error: createError } = useCreateFaq();
  const { mutate: updateFaq, isPending: isUpdating, error: updateError } = useUpdateFaq();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (faqData && !isAddMode) {
      setFormData({
        title: faqData.title || '',
        content: faqData.content || '',
      });
    }
  }, [faqData, isAddMode]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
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
    setTouched({ title: true, content: true });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        title: formData.title.trim(),
        content: formData.content.trim(),
      };

      if (isEditMode && faqData) {
        updateFaq({ id: faqData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/faqs');
          },
        });
      } else {
        createFaq(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/faqs');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit FAQ';
      case 'view': return 'FAQ Details';
      default: return 'Add New FAQ';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the FAQ information below';
      case 'view': return 'View FAQ details';
      default: return 'Create a new frequently asked question';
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

  if (id && !faqData && !isFetching) {
    return <ErrorMessage message="FAQ not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/faqs')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to FAQs</span>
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
            <HelpCircle className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? faqData?.title : 'FAQ Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${faqData?.id}` : 'Enter the question and answer'}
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
                <p className="text-sm text-foreground">{faqData?.title || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter the question"
                  value={formData.title}
                  onChange={handleChange('title')}
                  onBlur={handleBlur('title')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.title && errors.title ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.title && errors.title && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.title}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Answer Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Answer
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-4 min-h-[120px]">
                <p className="text-sm text-foreground whitespace-pre-wrap">{faqData?.content || '—'}</p>
              </div>
            ) : (
              <>
                <textarea
                  placeholder="Enter the answer"
                  value={formData.content}
                  onChange={handleChange('content')}
                  onBlur={handleBlur('content')}
                  disabled={isPending}
                  rows={6}
                  className={`w-full rounded-xl border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none ${
                    touched.content && errors.content ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.content && errors.content && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.content}
                  </p>
                )}
              </>
            )}
          </div>

          {/* View Mode: Timestamps */}
          {isViewMode && faqData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Created At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(faqData.createdAt)}
                </p>
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Updated At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(faqData.updatedAt)}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/faqs')}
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
                : (isEditMode ? 'Save Changes' : 'Create FAQ')
              }
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <button
              type="button"
              onClick={() => navigate(`/faqs/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit FAQ
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
