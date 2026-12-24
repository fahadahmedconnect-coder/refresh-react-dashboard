import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FolderOpen, Type, Hash, Calendar, ToggleLeft, ToggleRight, Syringe, Sparkles, Scissors, Leaf, Heart, Eye, Smile, ChevronDown } from 'lucide-react';
import { useGalleryCategory, useCreateGalleryCategory, useUpdateGalleryCategory } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Icon options for the picker
const ICON_OPTIONS = [
  { value: 'syringe', label: 'Syringe (Injectables)', icon: Syringe },
  { value: 'sparkles', label: 'Sparkles (Skin)', icon: Sparkles },
  { value: 'scissors', label: 'Scissors (Surgical)', icon: Scissors },
  { value: 'leaf', label: 'Leaf (Natural/Wellness)', icon: Leaf },
  { value: 'heart', label: 'Heart (Body)', icon: Heart },
  { value: 'eye', label: 'Eye (Eye Treatments)', icon: Eye },
  { value: 'smile', label: 'Smile (Facial)', icon: Smile },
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

  if (!values.icon) {
    errors.icon = 'Please select an icon';
  }

  if (values.sort_order === '' || values.sort_order === null || values.sort_order === undefined) {
    errors.sort_order = 'Sort order is required';
  } else if (isNaN(values.sort_order) || Number(values.sort_order) < 0) {
    errors.sort_order = 'Sort order must be a valid positive number';
  }

  return errors;
};

export default function CategoryFormPage() {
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
    navigate('/gallery/categories');
    return null;
  }
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    name: '',
    icon: '',
    sort_order: '1',
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isIconDropdownOpen, setIsIconDropdownOpen] = useState(false);

  // Fetch category data
  const { data: response, isLoading: isFetching, error: fetchError } = useGalleryCategory(id);
  const categoryData = response?.data;

  const { mutate: createCategory, isPending: isCreating, error: createError } = useCreateGalleryCategory();
  const { mutate: updateCategory, isPending: isUpdating, error: updateError } = useUpdateGalleryCategory();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (categoryData && !isAddMode) {
      setFormData({
        name: categoryData.name || '',
        icon: categoryData.icon || '',
        sort_order: categoryData.sort_order?.toString() || '1',
        is_active: categoryData.is_active ?? true,
      });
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

  const handleIconSelect = (iconValue) => {
    setFormData((prev) => ({ ...prev, icon: iconValue }));
    setIsIconDropdownOpen(false);
    if (errors.icon) {
      setErrors((prev) => ({ ...prev, icon: '' }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({ name: true, icon: true, sort_order: true });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        name: formData.name.trim(),
        icon: formData.icon,
        sort_order: Number(formData.sort_order),
        is_active: formData.is_active,
      };

      if (isEditMode && categoryData) {
        updateCategory({ id: categoryData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/gallery/categories');
          },
        });
      } else {
        createCategory(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/gallery/categories');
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
      default: return 'Create a new gallery category';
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

  const getIconComponent = (iconName) => {
    return ICON_MAP[iconName] || FolderOpen;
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

  const SelectedIcon = formData.icon ? getIconComponent(formData.icon) : FolderOpen;

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/gallery/categories')}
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
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center">
            <SelectedIcon className="h-8 w-8 text-primary" />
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
              {!isViewMode && <span className="text-destructive">*</span>}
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

          {/* Icon Picker */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <FolderOpen className="h-4 w-4 text-muted-foreground" />
              Category Icon
              {!isViewMode && <span className="text-destructive">*</span>}
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2">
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
              </div>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsIconDropdownOpen(!isIconDropdownOpen)}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-between ${
                    touched.icon && errors.icon ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {formData.icon ? (
                      <>
                        <SelectedIcon className="h-5 w-5 text-primary" />
                        <span className="capitalize">{formData.icon}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Select an icon</span>
                    )}
                  </div>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isIconDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown */}
                {isIconDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-lg z-50 py-2 max-h-64 overflow-y-auto">
                    {ICON_OPTIONS.map((option) => {
                      const IconComp = option.icon;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleIconSelect(option.value)}
                          className={`w-full px-4 py-2.5 flex items-center gap-3 hover:bg-muted transition-colors ${
                            formData.icon === option.value ? 'bg-primary/10 text-primary' : 'text-foreground'
                          }`}
                        >
                          <IconComp className="h-5 w-5" />
                          <span className="text-sm">{option.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {touched.icon && errors.icon && (
                  <p className="text-xs text-destructive flex items-center gap-1 mt-2">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.icon}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Sort Order Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Hash className="h-4 w-4 text-muted-foreground" />
              Sort Order
              {!isViewMode && <span className="text-destructive">*</span>}
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground font-mono">{categoryData?.sort_order || '—'}</p>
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

          {/* Status Field - Only in Edit Mode */}
          {isEditMode && (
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
              {/* Slug */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Slug
                </label>
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground font-mono">{categoryData.slug || '—'}</p>
                </div>
              </div>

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
            onClick={() => navigate('/gallery/categories')}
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
                : (isEditMode ? 'Save Changes' : 'Create Category')
              }
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <>
              <button
                type="button"
                onClick={() => navigate(`/gallery/treatments?category_id=${id}`)}
                className="flex-1 h-11 rounded-xl border border-primary text-primary text-sm font-medium hover:bg-primary/10 transition-colors"
              >
                View Treatments
              </button>
              <button
                type="button"
                onClick={() => navigate(`/gallery/categories/${id}?mode=edit`)}
                className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
              >
                Edit Category
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
