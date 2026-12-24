import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Award, Type, Users, Star, Image, Calendar } from 'lucide-react';
import { useRewards, useCreateReward, useUpdateReward } from './hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Reward title is required';
  } else if (values.title.trim().length < 2) {
    errors.title = 'Title must be at least 2 characters';
  } else if (values.title.trim().length > 100) {
    errors.title = 'Title must be less than 100 characters';
  }

  if (!values.referral_count) {
    errors.referral_count = 'Referral count is required';
  } else if (isNaN(values.referral_count) || Number(values.referral_count) < 0) {
    errors.referral_count = 'Referral count must be a valid positive number';
  }

  if (!values.reward_points) {
    errors.reward_points = 'Reward points is required';
  } else if (isNaN(values.reward_points) || Number(values.reward_points) < 0) {
    errors.reward_points = 'Reward points must be a valid positive number';
  }

  if (!values.icon_url.trim()) {
    errors.icon_url = 'Icon URL is required';
  } else if (!isValidUrl(values.icon_url.trim())) {
    errors.icon_url = 'Please enter a valid URL';
  }

  return errors;
};

// URL validation helper
const isValidUrl = (string) => {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
};

export default function RewardFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    title: '',
    referral_count: '',
    reward_points: '',
    icon_url: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Fetch rewards to get the current reward data
  const { data: response, isLoading: isFetching, error: fetchError } = useRewards();
  const rewardData = id ? response?.data?.find(r => r.id === parseInt(id)) : null;

  const { mutate: createReward, isPending: isCreating, error: createError } = useCreateReward();
  const { mutate: updateReward, isPending: isUpdating, error: updateError } = useUpdateReward();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (rewardData && !isAddMode) {
      setFormData({
        title: rewardData.title || '',
        referral_count: rewardData.referral_count?.toString() || '',
        reward_points: rewardData.reward_points?.toString() || '',
        icon_url: rewardData.icon_url || '',
      });
    }
  }, [rewardData, isAddMode]);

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
    setTouched({
      title: true,
      referral_count: true,
      reward_points: true,
      icon_url: true,
    });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        title: formData.title.trim(),
        referral_count: Number(formData.referral_count),
        reward_points: Number(formData.reward_points),
        icon_url: formData.icon_url.trim(),
      };

      if (isEditMode && rewardData) {
        updateReward({ id: rewardData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/rewards');
          },
        });
      } else {
        createReward(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/rewards');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Reward Tier';
      case 'view': return 'Reward Tier Details';
      default: return 'Add New Reward Tier';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the reward tier information below';
      case 'view': return 'View reward tier details';
      default: return 'Create a new reward tier';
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

  if (id && !rewardData && !isFetching) {
    return <ErrorMessage message="Reward tier not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/rewards')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Rewards</span>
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
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
            {isViewMode && rewardData?.icon_url ? (
              <img src={rewardData.icon_url} alt={rewardData.title} className="h-full w-full object-cover" />
            ) : (
              <Award className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? rewardData?.title : 'Reward Tier Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${rewardData?.id}` : 'Enter the reward tier details'}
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

          {/* Title Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Type className="h-4 w-4 text-muted-foreground" />
              Reward Title
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{rewardData?.title || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter reward title"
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

          {/* Two Column Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Referral Count Field */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Users className="h-4 w-4 text-muted-foreground" />
                Referral Count
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{rewardData?.referral_count ?? '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter referral count"
                    value={formData.referral_count}
                    onChange={handleChange('referral_count')}
                    onBlur={handleBlur('referral_count')}
                    disabled={isPending}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.referral_count && errors.referral_count ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.referral_count && errors.referral_count && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.referral_count}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Reward Points Field */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Star className="h-4 w-4 text-muted-foreground" />
                Reward Points
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{rewardData?.reward_points ?? '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter reward points"
                    value={formData.reward_points}
                    onChange={handleChange('reward_points')}
                    onBlur={handleBlur('reward_points')}
                    disabled={isPending}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.reward_points && errors.reward_points ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.reward_points && errors.reward_points && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.reward_points}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Icon URL Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Icon URL
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {rewardData?.icon_url ? (
                  <a href={rewardData.icon_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline break-all">
                    {rewardData.icon_url}
                  </a>
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <>
                <input
                  type="url"
                  placeholder="Enter icon URL"
                  value={formData.icon_url}
                  onChange={handleChange('icon_url')}
                  onBlur={handleBlur('icon_url')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.icon_url && errors.icon_url ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.icon_url && errors.icon_url && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.icon_url}
                  </p>
                )}
              </>
            )}
          </div>

          {/* View Mode: Timestamps */}
          {isViewMode && rewardData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Created At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(rewardData.createdAt)}
                </p>
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Updated At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(rewardData.updatedAt)}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/rewards')}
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
                : (isEditMode ? 'Save Changes' : 'Create Reward')
              }
            </button>
          )}
          {isViewMode && (
            <button
              type="button"
              onClick={() => navigate(`/rewards/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Reward
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
