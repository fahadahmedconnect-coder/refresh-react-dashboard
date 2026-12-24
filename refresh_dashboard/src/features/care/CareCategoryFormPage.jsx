import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FolderHeart, Type, FileText, SortAsc, Calendar, ToggleLeft, ToggleRight, Image, Upload, X, Syringe, Sparkles, Scissors, Leaf, Heart, Eye, Smile, ChevronDown, Pill, Activity } from 'lucide-react';
import { useCareCategory, useCreateCareCategory, useUpdateCareCategory, useUploadCareImage } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:3000';

// Icon options for the picker
const ICON_OPTIONS = [
  { value: 'syringe', label: 'Syringe (Injectables)', icon: Syringe },
  { value: 'sparkles', label: 'Sparkles (Skin)', icon: Sparkles },
  { value: 'scissors', label: 'Scissors (Surgical)', icon: Scissors },
  { value: 'leaf', label: 'Leaf (Natural/Wellness)', icon: Leaf },
  { value: 'heart', label: 'Heart (Body)', icon: Heart },
  { value: 'eye', label: 'Eye (Eye Treatments)', icon: Eye },
  { value: 'smile', label: 'Smile (Facial)', icon: Smile },
  { value: 'pill', label: 'Pill (Medication)', icon: Pill },
  { value: 'activity', label: 'Activity (Recovery)', icon: Activity },
];

// Icon mapping
const ICON_MAP = {
  syringe: Syringe,
  sparkles: Sparkles,
  scissors: Scissors,
  leaf: Leaf,
  heart: Heart,
  eye: Eye,
  smile: Smile,
  pill: Pill,
  activity: Activity,
};

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Category name is required';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (values.name.trim().length > 100) {
    errors.name = 'Name must be less than 100 characters';
  }

  if (values.sort_order === '' || values.sort_order === null) {
    errors.sort_order = 'Sort order is required';
  } else if (isNaN(values.sort_order) || Number(values.sort_order) < 0) {
    errors.sort_order = 'Sort order must be a valid positive number';
  }

  return errors;
};

export default function CareCategoryFormPage() {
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
    navigate('/care/categories');
    return null;
  }
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    name: '',
    icon: '',
    image: '',
    description: '',
    sort_order: 1,
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isIconDropdownOpen, setIsIconDropdownOpen] = useState(false);

  // Get icon component
  const getIconComponent = (iconName) => {
    return ICON_MAP[iconName] || FolderHeart;
  };

  const handleIconSelect = (iconValue) => {
    setFormData((prev) => ({ ...prev, icon: iconValue }));
    setIsIconDropdownOpen(false);
    if (errors.icon) {
      setErrors((prev) => ({ ...prev, icon: '' }));
    }
  };

  // Fetch category data
  const { data: response, isLoading: isFetching, error: fetchError } = useCareCategory(id);
  const categoryData = response?.data;

  const { mutate: createCategory, isPending: isCreating, error: createError } = useCreateCareCategory();
  const { mutate: updateCategory, isPending: isUpdating, error: updateError } = useUpdateCareCategory();
  const { mutate: uploadImage, isPending: isUploading } = useUploadCareImage();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (categoryData && !isAddMode) {
      setFormData({
        name: categoryData.name || '',
        icon: categoryData.icon || '',
        image: categoryData.image || '',
        description: categoryData.description || '',
        sort_order: categoryData.sort_order ?? 1,
        is_active: categoryData.is_active ?? true,
      });
      if (categoryData.image) {
        setImagePreview(categoryData.image);
      }
    }
  }, [categoryData, isAddMode]);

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

  // Handle image file selection and upload
  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  // Process image file (used by both click and drag-drop)
  const processImageFile = (file) => {
    // Validate file type (including SVG)
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    if (!file.type.startsWith('image/') && !validTypes.includes(file.type)) {
      setErrors((prev) => ({ ...prev, image: 'Please select an image file' }));
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: 'Image must be less than 5MB' }));
      return;
    }

    // Show local preview immediately
    setImagePreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, image: '' }));

    // Upload the image
    uploadImage(file, {
      onSuccess: (response) => {
        if (response.code === 200 && response.data?.[0]) {
          const imagePath = response.data[0];
          const fullImageUrl = `${UPLOAD_BASE_URL}/${imagePath}`;
          setFormData((prev) => ({ ...prev, image: fullImageUrl }));
        }
      },
      onError: () => {
        setErrors((prev) => ({ ...prev, image: 'Failed to upload image' }));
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

  // Remove selected image
  const handleRemoveImage = () => {
    setFormData((prev) => ({ ...prev, image: '' }));
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({ name: true, sort_order: true });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        name: formData.name.trim(),
        sort_order: Number(formData.sort_order),
        is_active: formData.is_active,
        ...(formData.icon.trim() && { icon: formData.icon.trim() }),
        ...(formData.description.trim() && { description: formData.description.trim() }),
        ...(formData.image && { image: formData.image }),
      };

      if (isEditMode && categoryData) {
        updateCategory({ id: categoryData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/care/categories');
          },
        });
      } else {
        createCategory(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/care/categories');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Category';
      case 'view': return 'Category Details';
      default: return 'Add New Category';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the category information below';
      case 'view': return 'View category details';
      default: return 'Create a new care category';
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

  if (id && !categoryData && !isFetching) {
    return <ErrorMessage message="Category not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/care/categories')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Categories</span>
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
            {isViewMode && categoryData?.image ? (
              <img src={categoryData.image} alt={categoryData.name} className="h-full w-full object-cover" />
            ) : (
              <FolderHeart className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? categoryData?.name : 'Category Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${categoryData?.id}` : 'Enter the category details'}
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

          {/* Name Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Type className="h-4 w-4 text-muted-foreground" />
              Category Name
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{categoryData?.name || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter category name"
                  value={formData.name}
                  onChange={handleChange('name')}
                  onBlur={handleBlur('name')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.name && errors.name ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.name && errors.name && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.name}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Icon Picker - COMMENTED OUT
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              Category Icon
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3 flex items-center gap-2">
                {categoryData?.icon && (
                  <>
                    {(() => {
                      const IconComp = getIconComponent(categoryData.icon);
                      return <IconComp className="h-5 w-5 text-primary" />;
                    })()}
                    <span className="text-sm text-foreground capitalize">{categoryData.icon}</span>
                  </>
                )}
                {!categoryData?.icon && <span className="text-sm text-foreground">—</span>}
              </div>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsIconDropdownOpen(!isIconDropdownOpen)}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.icon && errors.icon ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {formData.icon ? (
                      <>
                        {(() => {
                          const SelectedIcon = getIconComponent(formData.icon);
                          return <SelectedIcon className="h-5 w-5 text-primary" />;
                        })()}
                        <span className="capitalize">{formData.icon}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Select an icon</span>
                    )}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isIconDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                {isIconDropdownOpen && (
                  <div className="absolute z-10 mt-1 w-full bg-card border border-border rounded-xl shadow-lg max-h-60 overflow-y-auto">
                    {ICON_OPTIONS.map((option) => {
                      const IconComp = option.icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleIconSelect(option.value)}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted transition-colors first:rounded-t-xl last:rounded-b-xl ${
                            formData.icon === option.value ? 'bg-primary/10 text-primary' : 'text-foreground'
                          }`}
                        >
                          <IconComp className="h-5 w-5" />
                          <span>{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {touched.icon && errors.icon && (
                  <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.icon}
                  </p>
                )}
              </div>
            )}
          </div>
          */}

          {/* Image Upload Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Category Image
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {categoryData?.image ? (
                  <div className="space-y-2">
                    <img
                      src={categoryData.image}
                      alt={categoryData.name}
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
                        : errors.image
                          ? 'border-destructive bg-destructive/5'
                          : 'border-border hover:border-primary hover:bg-primary/5'
                    }`}
                  >
                    <Upload className={`h-8 w-8 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                    <span className={`text-sm ${isDragging ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                      {isDragging ? 'Drop image here' : 'Drag & drop or click to upload'}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      PNG, JPG, SVG up to 5MB
                    </span>
                  </div>
                )}

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.svg"
                  onChange={handleImageSelect}
                  className="hidden"
                />

                {/* Error Message */}
                {errors.image && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.image}
                  </p>
                )}

                {/* Upload Success Indicator */}
                {formData.image && !isUploading && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-green-600"></span>
                    Image uploaded successfully
                  </p>
                )}
              </div>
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
                <p className="text-sm text-foreground whitespace-pre-wrap">{categoryData?.description || '—'}</p>
              </div>
            ) : (
              <textarea
                placeholder="Enter description"
                value={formData.description}
                onChange={handleChange('description')}
                disabled={isPending}
                rows={4}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            )}
          </div>

          {/* Sort Order Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <SortAsc className="h-4 w-4 text-muted-foreground" />
              Sort Order
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{categoryData?.sort_order}</p>
              </div>
            ) : (
              <>
                <input
                  type="number"
                  min="0"
                  placeholder="Enter sort order"
                  value={formData.sort_order}
                  onChange={handleChange('sort_order')}
                  onBlur={handleBlur('sort_order')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.sort_order && errors.sort_order ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.sort_order && errors.sort_order && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.sort_order}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Status Field - Only in Edit Mode or Add Mode */}
          {!isViewMode && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                {formData.is_active ? (
                  <ToggleRight className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                )}
                Status
              </label>
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, is_active: !prev.is_active }))}
                disabled={isPending}
                className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                  formData.is_active ? 'border-green-300 bg-green-50/50' : 'border-border'
                }`}
              >
                <div className={`relative w-11 h-6 rounded-full transition-colors ${
                  formData.is_active ? 'bg-green-500' : 'bg-gray-300'
                }`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                    formData.is_active ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </div>
                <span className={`font-medium ${formData.is_active ? 'text-green-700' : 'text-muted-foreground'}`}>
                  {formData.is_active ? 'Active' : 'Inactive'}
                </span>
              </button>
            </div>
          )}

          {/* View Mode: Status & Timestamps */}
          {isViewMode && categoryData && (
            <>
              {/* Status */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </label>
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    categoryData.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {categoryData.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>

              {/* Guides Count */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Guides Count
                </label>
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{categoryData.guides_count || 0} guides</p>
                </div>
              </div>

              {/* Timestamps */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Calendar className="h-3 w-3" />
                    Created At
                  </label>
                  <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                    {formatDate(categoryData.createdAt)}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Calendar className="h-3 w-3" />
                    Updated At
                  </label>
                  <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                    {formatDate(categoryData.updatedAt)}
                  </p>
                </div>
              </div>
            </>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/care/categories')}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            {isViewMode ? 'Back to List' : 'Cancel'}
          </button>
          {!isViewMode && (
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isPending || isUploading}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
            >
              {isPending
                ? (isEditMode ? 'Saving...' : 'Creating...')
                : (isEditMode ? 'Save Changes' : 'Create Category')
              }
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <button
              type="button"
              onClick={() => navigate(`/care/categories/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Category
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
