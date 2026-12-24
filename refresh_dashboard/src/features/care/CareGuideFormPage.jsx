import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Type, FileText, Clock, SortAsc, Calendar, ToggleLeft, ToggleRight, Star, FolderHeart, ListOrdered, CheckSquare, Info, Plus, Trash2, GripVertical, Image, Upload, X } from 'lucide-react';
import { useCareGuide, useCreateCareGuide, useUpdateCareGuide, useCareCategories, useUploadCareImage } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:3000';

// Guide types
const GUIDE_TYPES = [
  { value: 'preparation', label: 'Preparation' },
  { value: 'aftercare', label: 'Aftercare' },
  { value: 'what_to_avoid', label: 'What to Avoid' },
];

// Section types
const SECTION_TYPES = [
  { value: 'numbered', label: 'Numbered List', icon: ListOrdered },
  { value: 'checklist', label: 'Checklist', icon: CheckSquare },
  { value: 'info', label: 'Info Box', icon: Info },
];

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Title is required';
  } else if (values.title.trim().length < 2) {
    errors.title = 'Title must be at least 2 characters';
  }

  if (!values.category_id) {
    errors.category_id = 'Category is required';
  }

  if (!values.type) {
    errors.type = 'Type is required';
  }

  if (values.read_time === '' || values.read_time === null) {
    errors.read_time = 'Read time is required';
  } else if (isNaN(values.read_time) || Number(values.read_time) < 1) {
    errors.read_time = 'Read time must be at least 1 minute';
  }

  if (values.sort_order === '' || values.sort_order === null) {
    errors.sort_order = 'Sort order is required';
  }

  return errors;
};

export default function CareGuideFormPage() {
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
    navigate('/care/guides');
    return null;
  }
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    category_id: '',
    title: '',
    type: 'preparation',
    read_time: 3,
    summary: '',
    cover_image: '',
    images: [],
    content: {
      sections: [
        { title: null, type: 'numbered', items: [''] }
      ]
    },
    sort_order: 1,
    is_featured: false,
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [additionalImages, setAdditionalImages] = useState([]);
  const [isDraggingMultiple, setIsDraggingMultiple] = useState(false);
  const multipleFileInputRef = useRef(null);

  // Fetch guide data
  const { data: response, isLoading: isFetching, error: fetchError } = useCareGuide(id);
  const guideData = response?.data;

  // Fetch categories for dropdown
  const { data: categoriesResponse } = useCareCategories();
  const categories = categoriesResponse?.data || [];

  const { mutate: createGuide, isPending: isCreating, error: createError } = useCreateCareGuide();
  const { mutate: updateGuide, isPending: isUpdating, error: updateError } = useUpdateCareGuide();
  const { mutate: uploadImage, isPending: isUploading } = useUploadCareImage();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (guideData && !isAddMode) {
      setFormData({
        category_id: guideData.category_id || '',
        title: guideData.title || '',
        type: guideData.type || 'preparation',
        read_time: guideData.read_time ?? 3,
        summary: guideData.summary || '',
        cover_image: guideData.cover_image || '',
        images: guideData.images || [],
        content: guideData.content || { sections: [{ title: null, type: 'numbered', items: [''] }] },
        sort_order: guideData.sort_order ?? 1,
        is_featured: guideData.is_featured ?? false,
        is_active: guideData.is_active ?? true,
      });
      if (guideData.cover_image) {
        setImagePreview(guideData.cover_image);
      }
      if (guideData.images?.length > 0) {
        setAdditionalImages(guideData.images.map(url => ({ url, uploaded: true })));
      }
    }
  }, [guideData, isAddMode]);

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
      setErrors((prev) => ({ ...prev, cover_image: 'Please select an image file' }));
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, cover_image: 'Image must be less than 5MB' }));
      return;
    }

    // Show local preview immediately
    setImagePreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, cover_image: '' }));

    // Upload the image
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
    if (file) {
      processImageFile(file);
    }
  };

  // Remove selected image
  const handleRemoveImage = () => {
    setFormData((prev) => ({ ...prev, cover_image: '' }));
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Multiple images handlers - upload sequentially to avoid CORS issues
  const [uploadQueue, setUploadQueue] = useState([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);

  const handleMultipleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Add files to queue and process sequentially
    const validFiles = files.filter(file => {
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
      return (file.type.startsWith('image/') || validTypes.includes(file.type)) && file.size <= 5 * 1024 * 1024;
    });

    // Add previews immediately
    const newPreviews = validFiles.map(file => ({
      id: Date.now() + Math.random(),
      file,
      preview: URL.createObjectURL(file),
      uploading: true
    }));

    setAdditionalImages(prev => [...prev, ...newPreviews]);
    setUploadQueue(prev => [...prev, ...newPreviews]);
  };

  // Process upload queue sequentially
  useEffect(() => {
    const processQueue = async () => {
      if (isProcessingQueue || uploadQueue.length === 0) return;

      setIsProcessingQueue(true);
      const item = uploadQueue[0];

      uploadImage(item.file, {
        onSuccess: (response) => {
          if (response.code === 200 && response.data?.[0]) {
            const imagePath = response.data[0];
            const fullImageUrl = `${UPLOAD_BASE_URL}/${imagePath}`;
            setAdditionalImages(prev =>
              prev.map(img => img.id === item.id ? { ...img, url: fullImageUrl, uploading: false, uploaded: true } : img)
            );
            setFormData(prev => ({ ...prev, images: [...prev.images, fullImageUrl] }));
          }
          setUploadQueue(prev => prev.slice(1));
          setIsProcessingQueue(false);
        },
        onError: () => {
          setAdditionalImages(prev => prev.filter(img => img.id !== item.id));
          setUploadQueue(prev => prev.slice(1));
          setIsProcessingQueue(false);
        },
      });
    };

    processQueue();
  }, [uploadQueue, isProcessingQueue, uploadImage]);

  const processMultipleImageFile = (file) => {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    if (!file.type.startsWith('image/') && !validTypes.includes(file.type)) {
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const tempId = Date.now() + Math.random();
    const newItem = { id: tempId, file, preview: previewUrl, uploading: true };

    setAdditionalImages(prev => [...prev, newItem]);
    setUploadQueue(prev => [...prev, newItem]);
  };

  const handleMultipleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleMultipleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingMultiple(true);
  };

  const handleMultipleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingMultiple(false);
  };

  const handleMultipleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingMultiple(false);
    const files = Array.from(e.dataTransfer.files || []);
    files.forEach(file => processMultipleImageFile(file));
  };

  const removeAdditionalImage = (index) => {
    const imageToRemove = additionalImages[index];
    setAdditionalImages(prev => prev.filter((_, i) => i !== index));
    if (imageToRemove?.url) {
      setFormData(prev => ({ ...prev, images: prev.images.filter(url => url !== imageToRemove.url) }));
    }
  };

  // Section handlers
  const addSection = () => {
    setFormData((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        sections: [...prev.content.sections, { title: '', type: 'numbered', items: [''] }]
      }
    }));
  };

  const removeSection = (sectionIndex) => {
    setFormData((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        sections: prev.content.sections.filter((_, i) => i !== sectionIndex)
      }
    }));
  };

  const updateSection = (sectionIndex, field, value) => {
    setFormData((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        sections: prev.content.sections.map((section, i) =>
          i === sectionIndex ? { ...section, [field]: value } : section
        )
      }
    }));
  };

  const addSectionItem = (sectionIndex) => {
    setFormData((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        sections: prev.content.sections.map((section, i) =>
          i === sectionIndex ? { ...section, items: [...section.items, ''] } : section
        )
      }
    }));
  };

  const removeSectionItem = (sectionIndex, itemIndex) => {
    setFormData((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        sections: prev.content.sections.map((section, i) =>
          i === sectionIndex
            ? { ...section, items: section.items.filter((_, j) => j !== itemIndex) }
            : section
        )
      }
    }));
  };

  const updateSectionItem = (sectionIndex, itemIndex, value) => {
    setFormData((prev) => ({
      ...prev,
      content: {
        ...prev.content,
        sections: prev.content.sections.map((section, i) =>
          i === sectionIndex
            ? { ...section, items: section.items.map((item, j) => j === itemIndex ? value : item) }
            : section
        )
      }
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({ title: true, category_id: true, type: true, read_time: true, sort_order: true });

    if (Object.keys(formErrors).length === 0) {
      // Clean up content - remove empty items and format sections
      const cleanedSections = formData.content.sections
        .map(section => ({
          title: section.title?.trim() || null,
          type: section.type,
          items: section.items.filter(item => item.trim() !== '')
        }))
        .filter(section => section.items.length > 0);

      const payload = {
        category_id: Number(formData.category_id),
        title: formData.title.trim(),
        type: formData.type,
        read_time: Number(formData.read_time),
        sort_order: Number(formData.sort_order),
        is_featured: formData.is_featured,
        is_active: formData.is_active,
        ...(formData.summary.trim() && { summary: formData.summary.trim() }),
        ...(formData.cover_image && { cover_image: formData.cover_image }),
        ...(formData.images.length > 0 && { images: formData.images }),
        content: { sections: cleanedSections },
      };

      if (isEditMode && guideData) {
        updateGuide({ id: guideData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/care/guides');
          },
        });
      } else {
        createGuide(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/care/guides');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Guide';
      case 'view': return 'Guide Details';
      default: return 'Add New Guide';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the guide information below';
      case 'view': return 'View guide details';
      default: return 'Create a new care guide';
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

  if (id && !guideData && !isFetching) {
    return <ErrorMessage message="Guide not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/care/guides')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Guides</span>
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
            <BookOpen className="h-8 w-8 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                {isViewMode ? guideData?.title : 'Guide Information'}
              </h2>
              {isViewMode && guideData?.is_featured && (
                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${guideData?.id}` : 'Enter the guide details'}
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

          {/* Category and Type Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Category Field */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FolderHeart className="h-4 w-4 text-muted-foreground" />
                Category
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{guideData?.category?.name || '—'}</p>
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
                    <option value="">Select category</option>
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

            {/* Type Field */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Type className="h-4 w-4 text-muted-foreground" />
                Type
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    guideData?.type === 'preparation'
                      ? 'bg-blue-100 text-blue-700'
                      : guideData?.type === 'aftercare'
                      ? 'bg-purple-100 text-purple-700'
                      : guideData?.type === 'what_to_avoid'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {guideData?.type_label || guideData?.type}
                  </span>
                </div>
              ) : (
                <>
                  <select
                    value={formData.type}
                    onChange={handleChange('type')}
                    onBlur={handleBlur('type')}
                    disabled={isPending}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.type && errors.type ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  >
                    {GUIDE_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                  {touched.type && errors.type && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.type}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Title Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Type className="h-4 w-4 text-muted-foreground" />
              Title
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{guideData?.title || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter guide title"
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

          {/* Summary Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Summary
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-4 min-h-[80px]">
                <p className="text-sm text-foreground whitespace-pre-wrap">{guideData?.summary || '—'}</p>
              </div>
            ) : (
              <textarea
                placeholder="Enter a brief summary"
                value={formData.summary}
                onChange={handleChange('summary')}
                disabled={isPending}
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            )}
          </div>

          {/* Cover Image Upload Field - COMMENTED OUT
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Cover Image
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {guideData?.cover_image ? (
                  <div className="space-y-2">
                    <img
                      src={guideData.cover_image}
                      alt={guideData.title}
                      className="max-w-xs rounded-lg"
                    />
                  </div>
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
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
                        : errors.cover_image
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
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.svg"
                  onChange={handleImageSelect}
                  className="hidden"
                />
                {errors.cover_image && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.cover_image}
                  </p>
                )}
                {formData.cover_image && !isUploading && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-green-600"></span>
                    Image uploaded successfully
                  </p>
                )}
              </div>
            )}
          </div>
          */}

          {/* Additional Images Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Additional Images
              <span className="text-xs text-muted-foreground font-normal">(Optional - Multiple allowed)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {guideData?.images?.length > 0 ? (
                  <div className="flex flex-wrap gap-3">
                    {guideData.images.map((img, index) => (
                      <img
                        key={index}
                        src={img}
                        alt={`Image ${index + 1}`}
                        className="h-20 w-20 rounded-lg object-cover border border-border"
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Existing Images */}
                {additionalImages.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {additionalImages.map((img, index) => (
                      <div key={img.id || index} className="relative">
                        <img
                          src={img.preview || img.url}
                          alt={`Image ${index + 1}`}
                          className="h-20 w-20 rounded-lg object-cover border border-border"
                        />
                        <button
                          type="button"
                          onClick={() => removeAdditionalImage(index)}
                          disabled={isPending || img.uploading}
                          className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-white flex items-center justify-center hover:bg-destructive/90 transition-colors shadow-md disabled:opacity-50"
                        >
                          <X className="h-3 w-3" />
                        </button>
                        {img.uploading && (
                          <div className="absolute inset-0 bg-black/50 rounded-lg flex items-center justify-center">
                            <LoadingSpinner size="sm" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Area */}
                <div
                  onClick={() => !(isPending || isUploading) && multipleFileInputRef.current?.click()}
                  onDragOver={handleMultipleDragOver}
                  onDragEnter={handleMultipleDragEnter}
                  onDragLeave={handleMultipleDragLeave}
                  onDrop={handleMultipleDrop}
                  className={`w-full h-24 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 transition-all ${
                    isPending || isUploading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                  } ${
                    isDraggingMultiple
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary hover:bg-primary/5'
                  }`}
                >
                  <Plus className={`h-6 w-6 ${isDraggingMultiple ? 'text-primary' : 'text-muted-foreground'}`} />
                  <span className={`text-sm ${isDraggingMultiple ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
                    {isDraggingMultiple ? 'Drop images here' : 'Add more images'}
                  </span>
                </div>

                {/* Hidden File Input */}
                <input
                  ref={multipleFileInputRef}
                  type="file"
                  accept="image/*,.svg"
                  multiple
                  onChange={handleMultipleImageSelect}
                  className="hidden"
                />
              </div>
            )}
          </div>

          {/* Read Time and Sort Order Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Read Time Field */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Read Time (minutes)
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{guideData?.read_time_label || `${guideData?.read_time} min`}</p>
                </div>
              ) : (
                <>
                  <input
                    type="number"
                    min="1"
                    placeholder="Enter read time"
                    value={formData.read_time}
                    onChange={handleChange('read_time')}
                    onBlur={handleBlur('read_time')}
                    disabled={isPending}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.read_time && errors.read_time ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.read_time && errors.read_time && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.read_time}
                    </p>
                  )}
                </>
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
                  <p className="text-sm text-foreground">{guideData?.sort_order}</p>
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
          </div>

          {/* Content Sections */}
          <div className="space-y-4 pt-4 border-t border-border/50">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Content Sections
              </label>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addSection}
                  disabled={isPending}
                  className="flex items-center gap-1.5 text-sm text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  Add Section
                </button>
              )}
            </div>

            {isViewMode ? (
              // View mode: Display sections nicely
              <div className="space-y-4">
                {guideData?.content?.sections?.map((section, index) => {
                  const SectionIcon = SECTION_TYPES.find(t => t.value === section.type)?.icon || ListOrdered;
                  return (
                    <div key={index} className="bg-muted/30 rounded-xl p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <SectionIcon className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium text-foreground">
                          {section.title || `Section ${index + 1}`}
                        </span>
                        <span className="text-xs text-muted-foreground px-2 py-0.5 bg-muted rounded-full">
                          {SECTION_TYPES.find(t => t.value === section.type)?.label || section.type}
                        </span>
                      </div>
                      <ul className={`space-y-2 ${section.type === 'numbered' ? 'list-decimal' : section.type === 'checklist' ? 'list-none' : 'list-none'} pl-5`}>
                        {section.items?.map((item, itemIndex) => (
                          <li key={itemIndex} className="text-sm text-foreground flex items-start gap-2">
                            {section.type === 'checklist' && (
                              <CheckSquare className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            )}
                            {section.type === 'info' && itemIndex === 0 && (
                              <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                            )}
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            ) : (
              // Edit/Add mode: Editable sections
              <div className="space-y-4">
                {formData.content.sections.map((section, sectionIndex) => (
                  <div key={sectionIndex} className="border border-border rounded-xl p-4 space-y-4">
                    <div className="flex items-center gap-3">
                      <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab" />

                      {/* Section Title */}
                      <input
                        type="text"
                        placeholder="Section title (optional)"
                        value={section.title || ''}
                        onChange={(e) => updateSection(sectionIndex, 'title', e.target.value)}
                        disabled={isPending}
                        className="flex-1 rounded-lg border border-border bg-background h-10 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                      />

                      {/* Section Type */}
                      <select
                        value={section.type}
                        onChange={(e) => updateSection(sectionIndex, 'type', e.target.value)}
                        disabled={isPending}
                        className="w-36 rounded-lg border border-border bg-background h-10 px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {SECTION_TYPES.map((type) => (
                          <option key={type.value} value={type.value}>{type.label}</option>
                        ))}
                      </select>

                      {/* Remove Section */}
                      {formData.content.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSection(sectionIndex)}
                          disabled={isPending}
                          className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Section Items */}
                    <div className="space-y-2 pl-8">
                      {section.items.map((item, itemIndex) => (
                        <div key={itemIndex} className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground w-6">
                            {section.type === 'numbered' ? `${itemIndex + 1}.` : '•'}
                          </span>
                          <input
                            type="text"
                            placeholder="Enter item text"
                            value={item}
                            onChange={(e) => updateSectionItem(sectionIndex, itemIndex, e.target.value)}
                            disabled={isPending}
                            className="flex-1 rounded-lg border border-border bg-background h-10 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                          />
                          {section.items.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSectionItem(sectionIndex, itemIndex)}
                              disabled={isPending}
                              className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addSectionItem(sectionIndex)}
                        disabled={isPending}
                        className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors disabled:opacity-50 pl-6"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Item
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Toggle Fields */}
          {!isViewMode && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              {/* Featured Toggle */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Star className="h-4 w-4 text-muted-foreground" />
                  Featured
                </label>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, is_featured: !prev.is_featured }))}
                  disabled={isPending}
                  className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    formData.is_featured ? 'border-amber-300 bg-amber-50/50' : 'border-border'
                  }`}
                >
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${
                    formData.is_featured ? 'bg-amber-500' : 'bg-gray-300'
                  }`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      formData.is_featured ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className={`font-medium ${formData.is_featured ? 'text-amber-700' : 'text-muted-foreground'}`}>
                    {formData.is_featured ? 'Yes' : 'No'}
                  </span>
                </button>
              </div>

              {/* Status Toggle */}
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
            </div>
          )}

          {/* View Mode: Status & Timestamps */}
          {isViewMode && guideData && (
            <>
              {/* Status Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Featured
                  </label>
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      guideData.is_featured
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {guideData.is_featured && <Star className="h-3 w-3 fill-current" />}
                      {guideData.is_featured ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </label>
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      guideData.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {guideData.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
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
                    {formatDate(guideData.createdAt)}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Calendar className="h-3 w-3" />
                    Updated At
                  </label>
                  <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                    {formatDate(guideData.updatedAt)}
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
            onClick={() => navigate('/care/guides')}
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
                : (isEditMode ? 'Save Changes' : 'Create Guide')
              }
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <button
              type="button"
              onClick={() => navigate(`/care/guides/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Guide
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
