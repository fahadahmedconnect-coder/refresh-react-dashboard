import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { MessageSquare, ArrowLeft, Save, Loader2 } from 'lucide-react';
import { useQuickReply, useCreateQuickReply, useUpdateQuickReply } from './hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Available icons
const ICON_OPTIONS = [
  { value: 'calendar', label: 'Calendar', emoji: '📅' },
  { value: 'question', label: 'Question', emoji: '❓' },
  { value: 'info', label: 'Info', emoji: '📋' },
  { value: 'help', label: 'Help', emoji: '💬' },
];

// Available categories
const CATEGORY_OPTIONS = [
  'booking',
  'billing',
  'treatment',
  'general',
  'support',
];

export default function QuickReplyFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    category: 'general',
    icon: 'help',
    sort_order: 0,
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const { data: response, isLoading, error } = useQuickReply(id);
  const { mutate: createQuickReply, isPending: isCreating } = useCreateQuickReply();
  const { mutate: updateQuickReply, isPending: isUpdating } = useUpdateQuickReply();

  const quickReply = response?.data;
  const isSaving = isCreating || isUpdating;

  // Populate form data when editing
  useEffect(() => {
    if (quickReply && (isEditMode || isViewMode)) {
      setFormData({
        title: quickReply.title || '',
        message: quickReply.message || '',
        category: quickReply.category || 'general',
        icon: quickReply.icon || 'help',
        sort_order: quickReply.sort_order ?? 0,
        is_active: quickReply.is_active ?? true,
      });
    }
  }, [quickReply, isEditMode, isViewMode]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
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
      message: formData.message.trim(),
      category: formData.category,
      icon: formData.icon,
      sort_order: parseInt(formData.sort_order, 10) || 0,
      is_active: formData.is_active,
    };

    if (isEditMode && id) {
      updateQuickReply(
        { id, ...payload },
        {
          onSuccess: () => {
            navigate('/quick-replies');
          },
        }
      );
    } else {
      createQuickReply(payload, {
        onSuccess: () => {
          navigate('/quick-replies');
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
          onClick={() => navigate('/quick-replies')}
          className="p-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <MessageSquare className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isAddMode ? 'Add Quick Reply' : isEditMode ? 'Edit Quick Reply' : 'View Quick Reply'}
            </h1>
            <p className="text-muted-foreground">
              {isAddMode ? 'Create a new quick reply suggestion' : quickReply?.title}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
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
              placeholder="e.g., Book an appointment"
              className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.title && touched.title ? 'border-red-500' : 'border-border'
              }`}
            />
            {errors.title && touched.title && (
              <p className="text-sm text-red-500">{errors.title}</p>
            )}
          </div>

          {/* Message */}
          <div className="space-y-2">
            <label htmlFor="message" className="block text-sm font-medium text-foreground">
              Message <span className="text-red-500">*</span>
            </label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isViewMode}
              placeholder="e.g., How do I book an appointment?"
              rows={3}
              className={`w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.message && touched.message ? 'border-red-500' : 'border-border'
              }`}
            />
            {errors.message && touched.message && (
              <p className="text-sm text-red-500">{errors.message}</p>
            )}
          </div>

          {/* Category & Icon Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Category */}
            <div className="space-y-2">
              <label htmlFor="category" className="block text-sm font-medium text-foreground">
                Category
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                disabled={isViewMode}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Icon */}
            <div className="space-y-2">
              <label htmlFor="icon" className="block text-sm font-medium text-foreground">
                Icon
              </label>
              <select
                id="icon"
                name="icon"
                value={formData.icon}
                onChange={handleChange}
                disabled={isViewMode}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {ICON_OPTIONS.map((icon) => (
                  <option key={icon.value} value={icon.value}>
                    {icon.emoji} {icon.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sort Order & Active Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Sort Order */}
            <div className="space-y-2">
              <label htmlFor="sort_order" className="block text-sm font-medium text-foreground">
                Sort Order
              </label>
              <input
                type="number"
                id="sort_order"
                name="sort_order"
                value={formData.sort_order}
                onChange={handleChange}
                disabled={isViewMode}
                min="0"
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>

            {/* Active */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">Status</label>
              <label className="flex items-center gap-3 h-11 px-4 rounded-xl border border-border bg-background cursor-pointer">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  disabled={isViewMode}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 disabled:opacity-60"
                />
                <span className="text-sm text-foreground">Active</span>
              </label>
            </div>
          </div>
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
                  {isEditMode ? 'Update Quick Reply' : 'Create Quick Reply'}
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/quick-replies')}>
              Cancel
            </Button>
          </div>
        )}

        {isViewMode && (
          <div className="flex items-center gap-3">
            <Button onClick={() => navigate(`/quick-replies/${id}?mode=edit`)}>
              Edit Quick Reply
            </Button>
            <Button variant="outline" onClick={() => navigate('/quick-replies')}>
              Back to List
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
