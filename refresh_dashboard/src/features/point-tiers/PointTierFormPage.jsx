import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Trophy, Type, FileText, TrendingUp, Image, Calendar, Upload, X } from 'lucide-react';
import { usePointTiers, useCreatePointTier, useUpdatePointTier, useUploadImage } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:3000';

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Title is required';
  } else if (values.title.trim().length < 2) {
    errors.title = 'Title must be at least 2 characters';
  } else if (values.title.trim().length > 100) {
    errors.title = 'Title must be less than 100 characters';
  }

  if (!values.minimum_points && values.minimum_points !== 0) {
    errors.minimum_points = 'Minimum points is required';
  } else if (isNaN(values.minimum_points) || Number(values.minimum_points) < 0) {
    errors.minimum_points = 'Minimum points must be a valid positive number';
  }

  if (!values.maximum_points) {
    errors.maximum_points = 'Maximum points is required';
  } else if (isNaN(values.maximum_points) || Number(values.maximum_points) < 0) {
    errors.maximum_points = 'Maximum points must be a valid positive number';
  } else if (Number(values.maximum_points) <= Number(values.minimum_points)) {
    errors.maximum_points = 'Maximum points must be greater than minimum points';
  }

  // icon_url validation removed - now using file upload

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

export default function PointTierFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnlyRole = isProvider || isStaff;

  // Force view mode for providers and staff, redirect if trying to add
  const requestedMode = searchParams.get('mode') || (id ? 'view' : 'add');
  const mode = isViewOnlyRole ? 'view' : requestedMode;

  // Redirect providers/staff away from add page
  if (isViewOnlyRole && !id) {
    navigate('/point-tiers');
    return null;
  }

  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    minimum_points: '',
    maximum_points: '',
    icon_url: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Fetch point tiers to get the current data
  const { data: response, isLoading: isFetching, error: fetchError } = usePointTiers();
  const tierData = id ? response?.data?.find(t => t.id === parseInt(id)) : null;

  const { mutate: createPointTier, isPending: isCreating, error: createError } = useCreatePointTier();
  const { mutate: updatePointTier, isPending: isUpdating, error: updateError } = useUpdatePointTier();
  const { mutate: uploadImage, isPending: isUploading } = useUploadImage();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (tierData && !isAddMode) {
      setFormData({
        title: tierData.title || '',
        description: tierData.description || '',
        minimum_points: tierData.minimum_points?.toString() || '',
        maximum_points: tierData.maximum_points?.toString() || '',
        icon_url: tierData.icon_url || '',
      });
      // Set image preview from existing URL
      if (tierData.icon_url) {
        setImagePreview(tierData.icon_url);
      }
    }
  }, [tierData, isAddMode]);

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

  // Handle icon file selection and upload
  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  // Process image file (used by both click and drag-drop)
  const processImageFile = (file) => {
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, icon_url: 'Please select an image file' }));
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, icon_url: 'Image must be less than 5MB' }));
      return;
    }

    // Show local preview immediately
    setImagePreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, icon_url: '' }));

    // Upload the image
    uploadImage(file, {
      onSuccess: (response) => {
        if (response.code === 200 && response.data?.[0]) {
          const imagePath = response.data[0];
          // Append base URL to create full URL
          const fullImageUrl = `${UPLOAD_BASE_URL}/${imagePath}`;
          setFormData((prev) => ({ ...prev, icon_url: fullImageUrl }));
        }
      },
      onError: () => {
        setErrors((prev) => ({ ...prev, icon_url: 'Failed to upload icon' }));
        setImagePreview(null);
      },
    });
  };

  // Drag and drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  // Remove selected icon
  const handleRemoveImage = () => {
    setFormData((prev) => ({ ...prev, icon_url: '' }));
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({
      title: true,
      minimum_points: true,
      maximum_points: true,
      icon_url: true,
    });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        title: formData.title.trim(),
        minimum_points: Number(formData.minimum_points),
        maximum_points: Number(formData.maximum_points),
        ...(formData.description.trim() && { description: formData.description.trim() }),
        ...(formData.icon_url.trim() && { icon_url: formData.icon_url.trim() }),
      };

      if (isEditMode && tierData) {
        updatePointTier({ id: tierData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/point-tiers');
          },
        });
      } else {
        createPointTier(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/point-tiers');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Point Tier';
      case 'view': return 'Point Tier Details';
      default: return 'Add New Point Tier';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the point tier information below';
      case 'view': return 'View point tier details';
      default: return 'Create a new point tier';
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

  if (id && !tierData && !isFetching) {
    return <ErrorMessage message="Point tier not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/point-tiers')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Point Tiers</span>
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
            {isViewMode && tierData?.icon_url ? (
              <img src={tierData.icon_url} alt={tierData.title} className="h-full w-full object-cover" />
            ) : (
              <Trophy className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? tierData?.title : 'Point Tier Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${tierData?.id}` : 'Enter the point tier details'}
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
              Tier Title
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{tierData?.title || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter tier title (e.g., Gold, Platinum)"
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

          {/* Description Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Description
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-4 min-h-[100px]">
                <p className="text-sm text-foreground whitespace-pre-wrap">{tierData?.description || '—'}</p>
              </div>
            ) : (
              <textarea
                placeholder="Enter description"
                value={formData.description}
                onChange={handleChange('description')}
                disabled={isPending || isUploading}
                rows={4}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            )}
          </div>

          {/* Two Column Grid - Points */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Minimum Points Field */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <TrendingUp className="h-4 w-4 text-green-500" />
                Minimum Points
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{tierData?.minimum_points?.toLocaleString() ?? '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter minimum points"
                    value={formData.minimum_points}
                    onChange={handleChange('minimum_points')}
                    onBlur={handleBlur('minimum_points')}
                    disabled={isPending}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.minimum_points && errors.minimum_points ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.minimum_points && errors.minimum_points && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.minimum_points}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Maximum Points Field */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <TrendingUp className="h-4 w-4 text-amber-500" />
                Maximum Points
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{tierData?.maximum_points?.toLocaleString() ?? '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter maximum points"
                    value={formData.maximum_points}
                    onChange={handleChange('maximum_points')}
                    onBlur={handleBlur('maximum_points')}
                    disabled={isPending}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.maximum_points && errors.maximum_points ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.maximum_points && errors.maximum_points && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.maximum_points}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Icon Upload Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Tier Icon
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {tierData?.icon_url ? (
                  <div className="space-y-2">
                    <img
                      src={tierData.icon_url}
                      alt={tierData.title}
                      className="max-w-xs rounded-lg"
                    />
                  </div>
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Image Preview */}
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="max-w-xs max-h-48 rounded-xl border border-border object-cover"
                    />
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      disabled={isPending || isUploading}
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-destructive text-white flex items-center justify-center hover:bg-destructive/90 transition-colors shadow-md disabled:opacity-50"
                    >
                      <X className="h-3 w-3" />
                    </button>
                    {isUploading && (
                      <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
                        <LoadingSpinner size="sm" />
                      </div>
                    )}
                  </div>
                ) : (
                  /* Upload Button with Drag & Drop */
                  <div
                    onClick={() => !(isPending || isUploading) && fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`w-full h-32 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${
                      isPending || isUploading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                    } ${
                      isDragging
                        ? 'border-primary bg-primary/10'
                        : errors.icon_url
                          ? 'border-destructive bg-destructive/5'
                          : 'border-border hover:border-primary hover:bg-primary/5'
                    }`}
                  >
                    <Upload className={`h-8 w-8 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                    <span className={`text-sm ${isDragging ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                      {isDragging ? 'Drop image here' : 'Drag & drop or click to upload'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      PNG, JPG up to 5MB
                    </span>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />

                {/* Error Message */}
                {errors.icon_url && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.icon_url}
                  </p>
                )}

                {/* Upload Success Indicator */}
                {formData.icon_url && !isUploading && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-green-600"></span>
                    Icon uploaded successfully
                  </p>
                )}
              </div>
            )}
          </div>

          {/* View Mode: Timestamps */}
          {isViewMode && tierData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Created At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(tierData.createdAt)}
                </p>
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Updated At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(tierData.updatedAt)}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/point-tiers')}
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
                : (isEditMode ? 'Save Changes' : 'Create Tier')
              }
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <button
              type="button"
              onClick={() => navigate(`/point-tiers/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Tier
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
