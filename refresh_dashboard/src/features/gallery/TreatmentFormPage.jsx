import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Stethoscope, Type, FileText, Hash, Calendar, ToggleLeft, ToggleRight, Upload, X, Clock, ArrowDown, Hourglass, Tag, Image, Plus, ChevronDown, Link } from 'lucide-react';
import { useGalleryTreatment, useCreateGalleryTreatment, useUpdateGalleryTreatment, useUploadTreatmentImage, useGalleryCategories } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:3000';

// Tag options
const TAG_OPTIONS = [
  { value: '', label: 'No Tag', color: '' },
  { value: 'popular', label: 'Popular', color: 'bg-blue-100 text-blue-700' },
  { value: 'trending', label: 'Trending', color: 'bg-purple-100 text-purple-700' },
  { value: 'new', label: 'New', color: 'bg-green-100 text-green-700' },
  { value: 'featured', label: 'Featured', color: 'bg-yellow-100 text-yellow-700' },
];

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Treatment name is required';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (values.name.trim().length > 100) {
    errors.name = 'Name must be less than 100 characters';
  }

  if (!values.category_id) {
    errors.category_id = 'Please select a category';
  }

  if (values.sort_order === '' || values.sort_order === null || values.sort_order === undefined) {
    errors.sort_order = 'Sort order is required';
  } else if (isNaN(values.sort_order) || Number(values.sort_order) < 0) {
    errors.sort_order = 'Sort order must be a valid positive number';
  }

  return errors;
};

export default function TreatmentFormPage() {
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
    navigate('/gallery/treatments');
    return null;
  }
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    description: '',
    cover_image: '',
    treatment_time: '',
    downtime: '',
    results_last: '',
    treatment_url: '',
    tag: '',
    sort_order: '1',
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Fetch categories for dropdown
  const { data: categoriesResponse } = useGalleryCategories({ is_active: true, per_page: 100 });
  const categories = categoriesResponse?.data || [];

  // Fetch treatment data
  const { data: response, isLoading: isFetching, error: fetchError } = useGalleryTreatment(id);
  const treatmentData = response?.data;

  const { mutate: createTreatment, isPending: isCreating, error: createError } = useCreateGalleryTreatment();
  const { mutate: updateTreatment, isPending: isUpdating, error: updateError } = useUpdateGalleryTreatment();
  const { mutate: uploadImage, isPending: isUploading } = useUploadTreatmentImage();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (treatmentData && !isAddMode) {
      setFormData({
        name: treatmentData.name || '',
        category_id: treatmentData.category_id?.toString() || '',
        description: treatmentData.description || '',
        cover_image: treatmentData.cover_image || '',
        treatment_time: treatmentData.treatment_time || '',
        downtime: treatmentData.downtime || '',
        results_last: treatmentData.results_last || '',
        treatment_url: treatmentData.treatment_url || '',
        tag: treatmentData.tag || '',
        sort_order: treatmentData.sort_order?.toString() || '1',
        is_active: treatmentData.is_active ?? true,
      });
      if (treatmentData.cover_image) {
        setImagePreview(treatmentData.cover_image);
      }
    }
  }, [treatmentData, isAddMode]);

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

  // Process image file
  const processImageFile = (file) => {
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, cover_image: 'Please select an image file' }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, cover_image: 'Image must be less than 5MB' }));
      return;
    }

    setImagePreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, cover_image: '' }));

    uploadImage(file, {
      onSuccess: (response) => {
        if (response.code === 200 && response.data?.[0]) {
          const imagePath = response.data[0];
          const fullImageUrl = `${UPLOAD_BASE_URL}/${imagePath}`;
          setFormData((prev) => ({ ...prev, cover_image: fullImageUrl }));
        }
      },
      onError: () => {
        setErrors((prev) => ({ ...prev, cover_image: 'Failed to upload image' }));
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
    if (file) processImageFile(file);
  };

  const handleRemoveImage = () => {
    setFormData((prev) => ({ ...prev, cover_image: '' }));
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({ name: true, category_id: true, sort_order: true });

    if (Object.keys(formErrors).length === 0) {
      const selectedTag = TAG_OPTIONS.find(t => t.value === formData.tag);
      const payload = {
        name: formData.name.trim(),
        category_id: Number(formData.category_id),
        sort_order: Number(formData.sort_order),
        is_active: formData.is_active,
        ...(formData.description.trim() && { description: formData.description.trim() }),
        ...(formData.cover_image && { cover_image: formData.cover_image }),
        ...(formData.treatment_time.trim() && { treatment_time: formData.treatment_time.trim() }),
        ...(formData.downtime.trim() && { downtime: formData.downtime.trim() }),
        ...(formData.results_last.trim() && { results_last: formData.results_last.trim() }),
        ...(formData.treatment_url.trim() && { treatment_url: formData.treatment_url.trim() }),
        ...(formData.tag && { tag: formData.tag, tag_label: selectedTag?.label || formData.tag }),
      };

      if (isEditMode && treatmentData) {
        updateTreatment({ id: treatmentData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/gallery/treatments');
          },
        });
      } else {
        createTreatment(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/gallery/treatments');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Treatment';
      case 'view': return 'Treatment Details';
      default: return 'Add New Treatment';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the treatment information below';
      case 'view': return 'View treatment details';
      default: return 'Create a new gallery treatment';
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

  if (id && !treatmentData && !isFetching) {
    return <ErrorMessage message="Treatment not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/gallery/treatments')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Treatments</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">{getPageTitle()}</h1>
        <p className="text-muted-foreground mt-1">{getPageSubtitle()}</p>
      </div>

      {/* Form Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 flex items-center gap-4 border-b border-border/50">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
            {isViewMode && treatmentData?.cover_image ? (
              <img src={treatmentData.cover_image} alt={treatmentData.name} className="h-full w-full object-cover" />
            ) : (
              <Stethoscope className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? treatmentData?.name : 'Treatment Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${treatmentData?.id}` : 'Enter the treatment details'}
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
              Treatment Name
              {!isViewMode && <span className="text-destructive">*</span>}
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{treatmentData?.name || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter treatment name"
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

          {/* Category Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Tag className="h-4 w-4 text-muted-foreground" />
              Category
              {!isViewMode && <span className="text-destructive">*</span>}
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{treatmentData?.category?.name || '—'}</p>
              </div>
            ) : (
              <>
                <select
                  value={formData.category_id}
                  onChange={handleChange('category_id')}
                  onBlur={handleBlur('category_id')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.category_id && errors.category_id ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                {touched.category_id && errors.category_id && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.category_id}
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
                <p className="text-sm text-foreground whitespace-pre-wrap">{treatmentData?.description || '—'}</p>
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

          {/* Treatment Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Treatment Time */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Treatment Time
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{treatmentData?.treatment_time || '—'}</p>
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., 15-30 min"
                  value={formData.treatment_time}
                  onChange={handleChange('treatment_time')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>

            {/* Downtime */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <ArrowDown className="h-4 w-4 text-muted-foreground" />
                Downtime
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{treatmentData?.downtime || '—'}</p>
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., None"
                  value={formData.downtime}
                  onChange={handleChange('downtime')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>

            {/* Results Last */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Hourglass className="h-4 w-4 text-muted-foreground" />
                Results Last
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{treatmentData?.results_last || '—'}</p>
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., 3-6 months"
                  value={formData.results_last}
                  onChange={handleChange('results_last')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>
          </div>

          {/* Treatment URL Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Link className="h-4 w-4 text-muted-foreground" />
              Treatment URL
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {treatmentData?.treatment_url ? (
                  <a
                    href={treatmentData.treatment_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline break-all"
                  >
                    {treatmentData.treatment_url}
                  </a>
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <input
                type="url"
                placeholder="https://example.com/treatment"
                value={formData.treatment_url}
                onChange={handleChange('treatment_url')}
                disabled={isPending}
                className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
              />
            )}
          </div>

          {/* Tag Dropdown */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Tag className="h-4 w-4 text-muted-foreground" />
              Tag
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {treatmentData?.tag ? (
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    TAG_OPTIONS.find(t => t.value === treatmentData.tag)?.color || 'bg-gray-100 text-gray-700'
                  }`}>
                    {treatmentData.tag_label || treatmentData.tag}
                  </span>
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <select
                value={formData.tag}
                onChange={handleChange('tag')}
                disabled={isPending}
                className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
              >
                {TAG_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            )}
          </div>

          {/* Cover Image Upload */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Cover Image
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {treatmentData?.cover_image ? (
                  <img src={treatmentData.cover_image} alt={treatmentData.name} className="max-w-xs rounded-lg" />
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img src={imagePreview} alt="Preview" className="max-w-xs max-h-48 rounded-xl border border-border object-cover" />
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
                  <div
                    onClick={() => !(isPending || isUploading) && fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`w-full h-32 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${
                      isPending || isUploading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                    } ${
                      isDragging ? 'border-primary bg-primary/10' : errors.cover_image ? 'border-destructive bg-destructive/5' : 'border-border hover:border-primary hover:bg-primary/5'
                    }`}
                  >
                    <Upload className={`h-8 w-8 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                    <span className={`text-sm ${isDragging ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                      {isDragging ? 'Drop image here' : 'Drag & drop or click to upload'}
                    </span>
                    <span className="text-xs text-muted-foreground">PNG, JPG up to 5MB</span>
                  </div>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                {errors.cover_image && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.cover_image}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Sort Order */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Hash className="h-4 w-4 text-muted-foreground" />
              Sort Order
              {!isViewMode && <span className="text-destructive">*</span>}
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground font-mono">{treatmentData?.sort_order || '—'}</p>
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

          {/* Status Toggle - Edit Mode Only */}
          {isEditMode && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                {formData.is_active ? <ToggleRight className="h-4 w-4 text-muted-foreground" /> : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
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
                <div className={`relative w-11 h-6 rounded-full transition-colors ${formData.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${formData.is_active ? 'translate-x-6' : 'translate-x-1'}`} />
                </div>
                <span className={`font-medium ${formData.is_active ? 'text-green-700' : 'text-muted-foreground'}`}>
                  {formData.is_active ? 'Active' : 'Inactive'}
                </span>
              </button>
            </div>
          )}

          {/* View Mode: Results Preview, Status & Timestamps */}
          {isViewMode && treatmentData && (
            <>
              {/* Results Preview */}
              {treatmentData.results && treatmentData.results.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-border/50">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Image className="h-4 w-4 text-muted-foreground" />
                      Before & After Results ({treatmentData.results_count || treatmentData.results.length})
                    </label>
                    <button
                      type="button"
                      onClick={() => navigate(`/gallery/results?treatment_id=${id}`)}
                      className="text-sm text-primary hover:text-primary/80 transition-colors"
                    >
                      View All
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {treatmentData.results.slice(0, 6).map((result) => (
                      <div
                        key={result.id}
                        onClick={() => navigate(`/gallery/results/${result.id}`)}
                        className="relative rounded-xl overflow-hidden border border-border/50 cursor-pointer hover:border-primary/50 transition-colors group"
                      >
                        <div className="grid grid-cols-2 aspect-[2/1]">
                          <img src={result.before_image} alt="Before" className="w-full h-full object-cover" />
                          <img src={result.after_image} alt="After" className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                          <span className="opacity-0 group-hover:opacity-100 text-white text-xs font-medium bg-black/50 px-2 py-1 rounded">
                            {result.patient_name}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Status */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </label>
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    treatmentData.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {treatmentData.is_active ? 'Active' : 'Inactive'}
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
                    {formatDate(treatmentData.createdAt)}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Calendar className="h-3 w-3" />
                    Updated At
                  </label>
                  <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                    {formatDate(treatmentData.updatedAt)}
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
            onClick={() => navigate('/gallery/treatments')}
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
              {isPending ? (isEditMode ? 'Saving...' : 'Creating...') : (isEditMode ? 'Save Changes' : 'Create Treatment')}
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <>
              <button
                type="button"
                onClick={() => navigate(`/gallery/results/add?treatment_id=${id}`)}
                className="flex-1 h-11 rounded-xl border border-primary text-primary text-sm font-medium hover:bg-primary/10 transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Result
              </button>
              <button
                type="button"
                onClick={() => navigate(`/gallery/treatments/${id}?mode=edit`)}
                className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
              >
                Edit Treatment
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
