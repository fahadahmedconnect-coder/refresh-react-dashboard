import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, ArrowLeft, Save, Loader2 } from 'lucide-react';
import { useAiDoc, useCreateAiDoc, useUpdateAiDoc } from './hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

export default function AiDocFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    title: '',
    content: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const { data: response, isLoading, error } = useAiDoc(id);
  const { mutate: createAiDoc, isPending: isCreating } = useCreateAiDoc();
  const { mutate: updateAiDoc, isPending: isUpdating } = useUpdateAiDoc();

  const document = response?.data;
  const isSaving = isCreating || isUpdating;

  // Populate form data when editing
  useEffect(() => {
    if (document && (isEditMode || isViewMode)) {
      setFormData({
        title: document.original_name || '',
        content: document.text_content || '',
      });
    }
  }, [document, isEditMode, isViewMode]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.content.trim()) {
      newErrors.content = 'Content is required';
    } else if (formData.content.trim().length < 50) {
      newErrors.content = 'Content must be at least 50 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const payload = {
      title: formData.title.trim(),
      content: formData.content.trim(),
    };

    if (isEditMode && id) {
      updateAiDoc(
        { id, ...payload },
        {
          onSuccess: () => {
            navigate('/ai-docs');
          },
        }
      );
    } else {
      createAiDoc(payload, {
        onSuccess: () => {
          navigate('/ai-docs');
        },
      });
    }
  };

  if (isLoading && id) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error && id) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/ai-docs')}
          className="p-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isAddMode ? 'Add Document' : isEditMode ? 'Edit Document' : 'View Document'}
            </h1>
            <p className="text-muted-foreground">
              {isAddMode ? 'Add a new document to the AI knowledge base' : document?.original_name}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <label htmlFor="title" className="block text-sm font-medium text-foreground">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isViewMode}
              placeholder="Enter document title"
              className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.title && touched.title ? 'border-red-500' : 'border-border'
              }`}
            />
            {errors.title && touched.title && (
              <p className="text-sm text-red-500">{errors.title}</p>
            )}
          </div>

          {/* Content */}
          <div className="space-y-2">
            <label htmlFor="content" className="block text-sm font-medium text-foreground">
              Content <span className="text-red-500">*</span>
            </label>
            <textarea
              id="content"
              name="content"
              value={formData.content}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isViewMode}
              placeholder="Enter document content (minimum 50 characters)"
              rows={12}
              className={`w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.content && touched.content ? 'border-red-500' : 'border-border'
              }`}
            />
            <div className="flex justify-between">
              {errors.content && touched.content ? (
                <p className="text-sm text-red-500">{errors.content}</p>
              ) : (
                <span />
              )}
              <p className="text-xs text-muted-foreground">
                {formData.content.length} characters
              </p>
            </div>
          </div>

          {/* Document Info (View/Edit mode) */}
          {document && (
            <div className="pt-4 border-t border-border">
              <h3 className="text-sm font-medium text-foreground mb-3">Document Info</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Status:</span>{' '}
                  <span className={`font-medium ${
                    document.status === 'indexed' ? 'text-green-600' :
                    document.status === 'pending' ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {document.status?.charAt(0).toUpperCase() + document.status?.slice(1)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground">Type:</span>{' '}
                  <span className="font-medium text-foreground">{document.doc_type || 'text'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Chunks:</span>{' '}
                  <span className="font-medium text-foreground">{document.chunk_count || 0}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Size:</span>{' '}
                  <span className="font-medium text-foreground">
                    {document.file_size ? `${(document.file_size / 1024).toFixed(1)} KB` : '—'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        {!isViewMode && (
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isEditMode ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {isEditMode ? 'Update Document' : 'Create Document'}
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/ai-docs')}>
              Cancel
            </Button>
          </div>
        )}

        {isViewMode && (
          <div className="flex items-center gap-3">
            <Button onClick={() => navigate(`/ai-docs/${id}?mode=edit`)}>
              Edit Document
            </Button>
            <Button variant="outline" onClick={() => navigate('/ai-docs')}>
              Back to List
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
