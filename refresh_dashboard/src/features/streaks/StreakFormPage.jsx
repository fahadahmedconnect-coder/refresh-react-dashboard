import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Flame, ArrowLeft, Save, Loader2 } from 'lucide-react';
import { useStreak, useCreateStreak, useUpdateStreak } from './hooks';
import { useBadges } from '@/features/badges/hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Streak type options
const STREAK_TYPE_OPTIONS = [
  { value: 'visit', label: 'Visit Streak' },
  { value: 'referral', label: 'Referral Streak' },
  { value: 'purchase', label: 'Purchase Streak' },
];

// Target unit options
const TARGET_UNIT_OPTIONS = [
  { value: 'days', label: 'Days' },
  { value: 'weeks', label: 'Weeks' },
  { value: 'months', label: 'Months' },
  { value: 'sessions', label: 'Sessions' },
  { value: 'referrals', label: 'Referrals' },
];

export default function StreakFormPage() {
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
    description: '',
    streak_type: 'visit',
    target_count: 7,
    target_unit: 'days',
    reward_points: 500,
    badge_id: '',
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const { data: response, isLoading, error } = useStreak(id);
  const { data: badgesResponse } = useBadges({ is_active: true });
  const { mutate: createStreak, isPending: isCreating } = useCreateStreak();
  const { mutate: updateStreak, isPending: isUpdating } = useUpdateStreak();

  const streak = response?.data;
  const badges = badgesResponse?.data || [];
  const isSaving = isCreating || isUpdating;

  useEffect(() => {
    if (streak && (isEditMode || isViewMode)) {
      setFormData({
        name: streak.name || '',
        icon: streak.icon || '',
        description: streak.description || '',
        streak_type: streak.streak_type || 'visit',
        target_count: streak.target_count || 7,
        target_unit: streak.target_unit || 'days',
        reward_points: streak.reward_points || 500,
        badge_id: streak.badge_id || '',
        is_active: streak.is_active ?? true,
      });
    }
  }, [streak, isEditMode, isViewMode]);

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (!formData.target_count || formData.target_count < 1) {
      newErrors.target_count = 'Target count must be at least 1';
    }

    if (!formData.reward_points || formData.reward_points < 0) {
      newErrors.reward_points = 'Reward points must be 0 or more';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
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
      description: formData.description.trim(),
      streak_type: formData.streak_type,
      target_count: formData.target_count,
      target_unit: formData.target_unit,
      reward_points: formData.reward_points,
      badge_id: formData.badge_id || null,
      is_active: formData.is_active,
    };

    if (isEditMode && id) {
      updateStreak(
        { id, ...payload },
        {
          onSuccess: () => {
            navigate('/streaks');
          },
        }
      );
    } else {
      createStreak(payload, {
        onSuccess: () => {
          navigate('/streaks');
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
          onClick={() => navigate('/streaks')}
          className="p-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-orange-100 flex items-center justify-center">
            <Flame className="h-5 w-5 text-orange-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isAddMode ? 'Add Streak' : isEditMode ? 'Edit Streak' : 'View Streak'}
            </h1>
            <p className="text-muted-foreground">
              {isAddMode ? 'Create a new streak challenge' : streak?.name}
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
              placeholder="e.g., Visit Streak"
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
              placeholder="e.g., Visit our spa 7 weeks in a row"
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
              placeholder="https://cdn.jsdelivr.net/npm/lucide-static@1.48.0/icons/flame.svg"
              className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>

          {/* Streak Type & Badge Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Streak Type */}
            <div className="space-y-2">
              <label htmlFor="streak_type" className="block text-sm font-medium text-foreground">
                Streak Type
              </label>
              <select
                id="streak_type"
                name="streak_type"
                value={formData.streak_type}
                onChange={handleChange}
                disabled={isViewMode}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {STREAK_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Badge */}
            <div className="space-y-2">
              <label htmlFor="badge_id" className="block text-sm font-medium text-foreground">
                Reward Badge
              </label>
              <select
                id="badge_id"
                name="badge_id"
                value={formData.badge_id}
                onChange={handleChange}
                disabled={isViewMode}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <option value="">No badge</option>
                {badges.map((badge) => (
                  <option key={badge.id} value={badge.id}>
                    {badge.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Target Count & Unit Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Target Count */}
            <div className="space-y-2">
              <label htmlFor="target_count" className="block text-sm font-medium text-foreground">
                Target Count <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                id="target_count"
                name="target_count"
                value={formData.target_count}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isViewMode}
                min="1"
                className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                  errors.target_count && touched.target_count ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.target_count && touched.target_count && (
                <p className="text-sm text-red-500">{errors.target_count}</p>
              )}
            </div>

            {/* Target Unit */}
            <div className="space-y-2">
              <label htmlFor="target_unit" className="block text-sm font-medium text-foreground">
                Target Unit
              </label>
              <select
                id="target_unit"
                name="target_unit"
                value={formData.target_unit}
                onChange={handleChange}
                disabled={isViewMode}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {TARGET_UNIT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Reward Points & Status Row */}
          <div className="grid grid-cols-2 gap-4">
            {/* Reward Points */}
            <div className="space-y-2">
              <label htmlFor="reward_points" className="block text-sm font-medium text-foreground">
                Reward Points <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                id="reward_points"
                name="reward_points"
                value={formData.reward_points}
                onChange={handleChange}
                onBlur={handleBlur}
                disabled={isViewMode}
                min="0"
                className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                  errors.reward_points && touched.reward_points ? 'border-red-500' : 'border-border'
                }`}
              />
              {errors.reward_points && touched.reward_points && (
                <p className="text-sm text-red-500">{errors.reward_points}</p>
              )}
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
                  {isEditMode ? 'Update Streak' : 'Create Streak'}
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/streaks')}>
              Cancel
            </Button>
          </div>
        )}

        {isViewMode && (
          <div className="flex items-center gap-3">
            <Button onClick={() => navigate(`/streaks/${id}?mode=edit`)}>
              Edit Streak
            </Button>
            <Button variant="outline" onClick={() => navigate('/streaks')}>
              Back to List
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
