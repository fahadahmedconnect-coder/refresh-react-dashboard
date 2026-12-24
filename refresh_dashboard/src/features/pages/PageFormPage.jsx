import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FileText, ChevronDown, Link as LinkIcon, Type, Hash, ExternalLink } from 'lucide-react';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';
import { RichTextEditor } from '@/shared/components/ui';
import { usePage, useCreatePage, useUpdatePage } from './hooks';
import { StructuredContentBuilder } from './components';

const CONTENT_TYPES = [
  { value: 'text', label: 'Text', description: 'Rich text content with formatting' },
  { value: 'structured', label: 'Structured', description: 'Options with steps' },
];

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Title is required';
  } else if (values.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters';
  } else if (values.title.trim().length > 100) {
    errors.title = 'Title must be less than 100 characters';
  }

  if (values.contentType === 'structured') {
    if (!values.structuredContent?.title?.trim()) {
      errors.content = 'Content title is required';
    } else if (!values.structuredContent?.options?.length) {
      errors.content = 'At least one option is required';
    } else {
      const hasInvalidOption = values.structuredContent.options.some(
        (opt) => !opt.id?.trim() || !opt.title?.trim()
      );
      if (hasInvalidOption) {
        errors.content = 'Each option must have an ID and title';
      }
    }
  } else {
    if (!values.content.trim()) {
      errors.content = 'Content is required';
    } else if (values.content.trim().length < 10) {
      errors.content = 'Content must be at least 10 characters';
    }
  }

  if (!values.url.trim()) {
    errors.url = 'URL is required';
  } else {
    const urlPattern = /^https?:\/\/[\da-z.-]+\.[a-z.]{2,6}([/\w .-]*)*\/?$/i;
    if (!urlPattern.test(values.url.trim())) {
      errors.url = 'Please enter a valid URL starting with http:// or https://';
    }
  }

  return errors;
};

const isStructuredContent = (content) => {
  if (typeof content === 'object' && content !== null) return true;
  return false;
};

export default function PageFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    url: '',
    contentType: 'text',
    structuredContent: { title: '', options: [] },
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const { data: fetchedPageResponse, isLoading: isFetching, error: fetchError } = usePage(id);
  const pageData = fetchedPageResponse?.data;

  const { mutate: createPage, isPending: isCreating, error: createError } = useCreatePage();
  const { mutate: updatePage, isPending: isUpdating, error: updateError } = useUpdatePage();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (pageData && !isAddMode) {
      const isStructured = isStructuredContent(pageData.content);
      setFormData({
        title: pageData.title || '',
        content: isStructured ? '' : pageData.content || '',
        url: pageData.url || '',
        contentType: isStructured ? 'structured' : 'text',
        structuredContent: isStructured ? pageData.content : { title: '', options: [] },
      });
    }
  }, [pageData, isAddMode]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Handle rich text editor changes (passes value directly, not event)
  const handleRichTextChange = (field) => (value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleStructuredContentChange = (newContent) => {
    setFormData((prev) => ({ ...prev, structuredContent: newContent }));
    if (errors.content) {
      setErrors((prev) => ({ ...prev, content: '' }));
    }
  };

  const handleContentTypeChange = (type) => {
    setFormData((prev) => ({ ...prev, contentType: type }));
    setIsDropdownOpen(false);
    if (errors.content) {
      setErrors((prev) => ({ ...prev, content: '' }));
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
    setTouched({ title: true, content: true, url: true });

    if (Object.keys(formErrors).length === 0) {
      const contentValue = formData.contentType === 'structured'
        ? formData.structuredContent
        : formData.content.trim();

      const payload = {
        title: formData.title.trim(),
        content: contentValue,
        url: formData.url.trim(),
      };

      if (isEditMode && pageData) {
        updatePage({ id: pageData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/pages');
          },
        });
      } else {
        createPage(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/pages');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Page';
      case 'view': return 'Page Details';
      default: return 'Create New Page';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the page information below';
      case 'view': return 'View page details and content';
      default: return 'Fill in the details to create a new page';
    }
  };

  const getContentTypeLabel = () => {
    const type = CONTENT_TYPES.find(t => t.value === formData.contentType);
    return type?.label || 'Select Type';
  };

  const renderStructuredContent = (content) => {
    if (typeof content !== 'object') return null;
    return (
      <div className="space-y-4">
        {content.title && (
          <h4 className="text-base font-semibold text-foreground">{content.title}</h4>
        )}
        {content.options?.map((option, idx) => (
          <div key={option.id || idx} className="bg-muted/30 rounded-xl p-4 space-y-3">
            <h5 className="text-sm font-medium text-primary">{option.title}</h5>
            {option.steps?.map((step) => (
              <div key={step.step} className="flex gap-3 pl-2">
                <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-xs font-medium text-primary">{step.step}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{step.title}</p>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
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

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/pages')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Pages</span>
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
            <FileText className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? pageData?.title : 'Page Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `/${pageData?.slug}` : 'Enter the details for your page'}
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

          {/* Title & Content Type Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Title Field */}
            <div className="md:col-span-2 space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Type className="h-4 w-4 text-muted-foreground" />
                Title
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{pageData?.title || '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Enter page title"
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

            {/* Content Type Selector */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Hash className="h-4 w-4 text-muted-foreground" />
                Content Type
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${
                    isStructuredContent(pageData?.content)
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {isStructuredContent(pageData?.content) ? 'Structured' : 'Text'}
                  </span>
                </div>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    disabled={isPending}
                    className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span>{getContentTypeLabel()}</span>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isDropdownOpen && (
                    <div className="absolute z-10 w-full mt-2 bg-card border border-border rounded-xl shadow-lg overflow-hidden">
                      {CONTENT_TYPES.map((type) => (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() => handleContentTypeChange(type.value)}
                          className={`w-full px-4 py-3 text-left hover:bg-muted/50 transition-colors ${
                            formData.contentType === type.value ? 'bg-primary/5' : ''
                          }`}
                        >
                          <p className={`text-sm font-medium ${formData.contentType === type.value ? 'text-primary' : 'text-foreground'}`}>
                            {type.label}
                          </p>
                          <p className="text-xs text-muted-foreground">{type.description}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Content Field */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Content
              </label>
              {!isViewMode && formData.contentType === 'structured' && (
                <span className="text-xs text-muted-foreground">
                  Build your content with options and steps
                </span>
              )}
            </div>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-3 sm:px-4 py-3 sm:py-4 min-h-[120px] max-h-[400px] overflow-auto">
                {isStructuredContent(pageData?.content) ? (
                  renderStructuredContent(pageData.content)
                ) : (
                  <div
                    className="text-sm text-foreground prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: pageData?.content || '—' }}
                  />
                )}
              </div>
            ) : formData.contentType === 'structured' ? (
              <>
                <div className="border border-border rounded-xl sm:rounded-2xl overflow-hidden bg-background">
                  {/* Structured Content Header */}
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 px-4 sm:px-5 py-3 sm:py-4 border-b border-border/50">
                    <h3 className="text-xs sm:text-sm font-semibold text-foreground">Structured Content Builder</h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1">
                      Create organized content with multiple options, each containing step-by-step instructions
                    </p>
                  </div>
                  {/* Builder Content */}
                  <div className="p-3 sm:p-5">
                    <StructuredContentBuilder
                      value={formData.structuredContent}
                      onChange={handleStructuredContentChange}
                      disabled={isPending}
                    />
                  </div>
                </div>
                {touched.content && errors.content && (
                  <p className="text-xs text-destructive flex items-center gap-1 mt-2">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.content}
                  </p>
                )}
              </>
            ) : (
              <>
                <RichTextEditor
                  value={formData.content}
                  onChange={handleRichTextChange('content')}
                  placeholder="Enter your page content with formatting..."
                  disabled={isPending}
                  rows={6}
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

          {/* URL Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <LinkIcon className="h-4 w-4 text-muted-foreground" />
              External URL
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {pageData?.url ? (
                  <a
                    href={pageData.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline inline-flex items-center gap-2"
                  >
                    {pageData.url}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <p className="text-sm text-muted-foreground">—</p>
                )}
              </div>
            ) : (
              <>
                <input
                  type="url"
                  placeholder="https://example.com"
                  value={formData.url}
                  onChange={handleChange('url')}
                  onBlur={handleBlur('url')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.url && errors.url ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.url && errors.url && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.url}
                  </p>
                )}
              </>
            )}
          </div>

          {/* View Mode: Additional Info */}
          {isViewMode && (pageData?.slug || pageData?.id) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              {pageData?.slug && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Slug
                  </label>
                  <p className="text-sm text-foreground font-mono bg-muted/30 rounded-lg px-3 py-2">
                    /{pageData.slug}
                  </p>
                </div>
              )}
              {pageData?.id && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Page ID
                  </label>
                  <p className="text-sm text-foreground font-mono bg-muted/30 rounded-lg px-3 py-2">
                    #{pageData.id}
                  </p>
                </div>
              )}
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/pages')}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            {isViewMode ? 'Back to List' : 'Cancel'}
          </button>
          {!isViewMode && (
            <button
              type="submit"
              form="page-form"
              onClick={handleSubmit}
              disabled={isPending}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
            >
              {isPending
                ? (isEditMode ? 'Saving...' : 'Creating...')
                : (isEditMode ? 'Save Changes' : 'Create Page')
              }
            </button>
          )}
          {isViewMode && (
            <button
              type="button"
              onClick={() => navigate(`/pages/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Page
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
