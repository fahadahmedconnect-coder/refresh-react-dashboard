import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Award, ArrowLeft, Save, Loader2 } from 'lucide-react';
import { useBadge, useCreateBadge, useUpdateBadge } from './hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Badge type options
const BADGE_TYPE_OPTIONS = [
  { value: 'streak', label: 'Streak Badge' },
  { value: 'achievement', label: 'Achievement Badge' },
  { value: 'milestone', label: 'Milestone Badge' },
];

export default function BadgeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    name: '',
    icon: '',
    background_color: 'FFD700',
    description: '',
    badge_type: 'streak',
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const { data: response, isLoading, error } = useBadge(id);
  const { mutate: createBadge, isPending: isCreating } = useCreateBadge();
  const { mutate: updateBadge, isPending: isUpdating } = useUpdateBadge();

  const badge = response?.data;
  const isSaving = isCreating || isUpdating;

  useEffect(() => {
    if (badge && (isEditMode || isViewMode)) {
      setFormData({
        name: badge.name || '',
        icon: badge.icon || '',
        background_color: badge.background_color?.replace('#', '') || 'FFD700',
        description: badge.description || '',
        badge_type: badge.badge_type || 'streak',
        is_active: badge.is_active ?? true,
      });
    }
  }, [badge, isEditMode, isViewMode]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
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
      name: formData.name.trim(),
      icon: formData.icon.trim() || undefined,
      background_color: formData.background_color,
      description: formData.description.trim(),
      badge_type: formData.badge_type,
      is_active: formData.is_active,
    };

    if (isEditMode && id) {
      updateBadge(
        { id, ...payload },
        {
          onSuccess: () => {
            navigate('/badges');
          },
        }
      );
    } else {
      createBadge(payload, {
        onSuccess: () => {
          navigate('/badges');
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
          onClick={() => navigate('/badges')}
          className="p-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-3">
          <div
            className="h-10 w-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: `#${formData.background_color}20` }}
          >
            <Award className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isAddMode ? 'Add Badge' : isEditMode ? 'Edit Badge' : 'View Badge'}
            </h1>
            <p className="text-muted-foreground">
              {isAddMode ? 'Create a new achievement badge' : badge?.name}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6">
          {/* Name */}
          <div className="space-y-2">
            <label htmlFor="name" className="block text-sm font-medium text-foreground">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isViewMode}
              placeholder="e.g., Glow Getter"
              className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.name && touched.name ? 'border-red-500' : 'border-border'
              }`}
            />
            {errors.name && touched.name && (
              <p className="text-sm text-red-500">{errors.name}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label htmlFor="description" className="block text-sm font-medium text-foreground">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isViewMode}
              placeholder="e.g., Awarded for completing 3 consecutive visits"
              rows={3}
              className={`w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.description && touched.description ? 'border-red-500' : 'border-border'
              }`}
            />
            {errors.description && touched.description && (
              <p className="text-sm text-red-500">{errors.description}</p>
            )}
          </div>

          {/* Icon URL */}
          <div className="space-y-2">
            <label htmlFor="icon" className="block text-sm font-medium text-foreground">
              Icon URL
            </label>
            <input
              type="url"
              id="icon"
              name="icon"
              value={formData.icon}
              onChange={handleChange}
              disabled={isViewMode}
              placeholder="https://example.com/badge-icon.svg"
              className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            />
            <p className="text-xs text-muted-foreground">
              Lucide icons: https://cdn.jsdelivr.net/npm/lucide-static@1.48.0/icons/[name].svg
            </p>
          </div>

          {/* Badge Type & Background Color Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Badge Type */}
            <div className="space-y-2">
              <label htmlFor="badge_type" className="block text-sm font-medium text-foreground">
                Badge Type
              </label>
              <select
                id="badge_type"
                name="badge_type"
                value={formData.badge_type}
                onChange={handleChange}
                disabled={isViewMode}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {BADGE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Background Color */}
            <div className="space-y-2">
              <label htmlFor="background_color" className="block text-sm font-medium text-foreground">
                Background Color
              </label>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">#</span>
                <input
                  type="text"
                  id="background_color"
                  name="background_color"
                  value={formData.background_color}
                  onChange={handleChange}
                  disabled={isViewMode}
                  maxLength={6}
                  placeholder="FFD700"
                  className="flex-1 h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed font-mono"
                />
                <div
                  className="h-11 w-11 rounded-xl border border-border"
                  style={{ backgroundColor: `#${formData.background_color}` }}
                />
              </div>
            </div>
          </div>

          {/* Active Status */}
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
                  {isEditMode ? 'Update Badge' : 'Create Badge'}
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/badges')}>
              Cancel
            </Button>
          </div>
        )}

        {isViewMode && (
          <div className="flex items-center gap-3">
            <Button onClick={() => navigate(`/badges/${id}?mode=edit`)}>
              Edit Badge
            </Button>
            <Button variant="outline" onClick={() => navigate('/badges')}>
              Back to List
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
