import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FileText, Type, AlignLeft, Image, Link, Calendar, ToggleLeft, ToggleRight, Camera, Upload, X } from 'lucide-react';
import { useBlogs, useCreateBlog, useUpdateBlog, useUploadImage } from './hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';
import { RichTextEditor } from '@/shared/components/ui';

const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:3000';

// Status constants
const STATUS = {
  INACTIVE: 0,
  ACTIVE: 1,
};

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Blog title is required';
  } else if (values.title.trim().length < 2) {
    errors.title = 'Title must be at least 2 characters';
  } else if (values.title.trim().length > 200) {
    errors.title = 'Title must be less than 200 characters';
  }

  if (!values.description.trim()) {
    errors.description = 'Description is required';
  } else if (values.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters';
  }

  if (!values.image_url.trim()) {
    errors.image_url = 'Blog image is required';
  }

  if (!values.cta_link.trim()) {
    errors.cta_link = 'CTA link is required';
  } else if (!isValidUrl(values.cta_link.trim())) {
    errors.cta_link = 'Please enter a valid URL';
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

export default function BlogFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image_url: '',
    cta_link: '',
    status: STATUS.ACTIVE,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Fetch blogs to get the current blog data
  const { data: response, isLoading: isFetching, error: fetchError } = useBlogs();
  const blogData = id ? response?.data?.find(b => b.id === parseInt(id)) : null;

  const { mutate: createBlog, isPending: isCreating, error: createError } = useCreateBlog();
  const { mutate: updateBlog, isPending: isUpdating, error: updateError } = useUpdateBlog();
  const { mutate: uploadImage, isPending: isUploading } = useUploadImage();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (blogData && !isAddMode) {
      setFormData({
        title: blogData.title || '',
        description: blogData.description || '',
        image_url: blogData.image_url || '',
        cta_link: blogData.cta_link || '',
        status: blogData.status ?? STATUS.ACTIVE,
      });
      // Set image preview from existing URL
      if (blogData.image_url) {
        setImagePreview(blogData.image_url);
      }
    }
  }, [blogData, isAddMode]);

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  // Handle rich text editor changes (passes value directly, not event)
  const handleRichTextChange = (field) => (value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleStatusToggle = () => {
    setFormData((prev) => ({
      ...prev,
      status: prev.status === STATUS.ACTIVE ? STATUS.INACTIVE : STATUS.ACTIVE,
    }));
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
    // Validate file type
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, image_url: 'Please select an image file' }));
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image_url: 'Image must be less than 5MB' }));
      return;
    }

    // Show local preview immediately
    setImagePreview(URL.createObjectURL(file));
    setErrors((prev) => ({ ...prev, image_url: '' }));

    // Upload the image
    uploadImage(file, {
      onSuccess: (response) => {
        if (response.code === 200 && response.data?.[0]) {
          const imagePath = response.data[0];
          // Append base URL to create full URL
          const fullImageUrl = `${UPLOAD_BASE_URL}/${imagePath}`;
          setFormData((prev) => ({ ...prev, image_url: fullImageUrl }));
        }
      },
      onError: () => {
        setErrors((prev) => ({ ...prev, image_url: 'Failed to upload image' }));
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
    setFormData((prev) => ({ ...prev, image_url: '' }));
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
      description: true,
      image_url: true,
      cta_link: true,
    });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        image_url: formData.image_url.trim(),
        cta_link: formData.cta_link.trim(),
        ...(isEditMode && { status: formData.status }),
      };

      if (isEditMode && blogData) {
        updateBlog({ id: blogData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/blogs');
          },
        });
      } else {
        createBlog(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/blogs');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Blog';
      case 'view': return 'Blog Details';
      default: return 'Add New Blog';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the blog information below';
      case 'view': return 'View blog details';
      default: return 'Create a new blog post';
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

  if (id && !blogData && !isFetching) {
    return <ErrorMessage message="Blog not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/blogs')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Blogs</span>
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
            {isViewMode && blogData?.image_url ? (
              <img src={blogData.image_url} alt={blogData.title} className="h-full w-full object-cover" />
            ) : (
              <FileText className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? blogData?.title : 'Blog Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${blogData?.id}` : 'Enter the blog details'}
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
              Blog Title
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{blogData?.title || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter blog title"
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
              <AlignLeft className="h-4 w-4 text-muted-foreground" />
              Description
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-4 min-h-[100px]">
                <div
                  className="text-sm text-foreground prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: blogData?.description || '—' }}
                />
              </div>
            ) : (
              <>
                <RichTextEditor
                  value={formData.description}
                  onChange={handleRichTextChange('description')}
                  placeholder="Enter blog description with formatting..."
                  disabled={isPending || isUploading}
                  rows={5}
                />
                {touched.description && errors.description && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.description}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Image Upload Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Blog Image
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {blogData?.image_url ? (
                  <div className="space-y-2">
                    <img
                      src={blogData.image_url}
                      alt={blogData.title}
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
                        : errors.image_url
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
                {errors.image_url && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.image_url}
                  </p>
                )}

                {/* Upload Success Indicator */}
                {formData.image_url && !isUploading && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-green-600"></span>
                    Image uploaded successfully
                  </p>
                )}
              </div>
            )}
          </div>

          {/* CTA Link Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Link className="h-4 w-4 text-muted-foreground" />
              CTA Link
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {blogData?.cta_link ? (
                  <a href={blogData.cta_link} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline break-all">
                    {blogData.cta_link}
                  </a>
                ) : (
                  <p className="text-sm text-foreground">—</p>
                )}
              </div>
            ) : (
              <>
                <input
                  type="url"
                  placeholder="Enter CTA link"
                  value={formData.cta_link}
                  onChange={handleChange('cta_link')}
                  onBlur={handleBlur('cta_link')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.cta_link && errors.cta_link ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.cta_link && errors.cta_link && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.cta_link}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Status Field (only in edit mode) */}
          {(isEditMode || isViewMode) && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                {formData.status === STATUS.ACTIVE ? (
                  <ToggleRight className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                )}
                Status
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    blogData?.status === STATUS.ACTIVE
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  }`}>
                    {blogData?.status === STATUS.ACTIVE ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleStatusToggle}
                  disabled={isPending}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    formData.status === STATUS.ACTIVE
                      ? 'border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-900/20'
                      : 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-900/20'
                  }`}
                >
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${
                    formData.status === STATUS.ACTIVE ? 'bg-green-500' : 'bg-red-400'
                  }`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      formData.status === STATUS.ACTIVE ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className={`text-sm font-medium ${
                    formData.status === STATUS.ACTIVE ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'
                  }`}>
                    {formData.status === STATUS.ACTIVE ? 'Active' : 'Inactive'}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* View Mode: Timestamps */}
          {isViewMode && blogData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Created At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(blogData.createdAt)}
                </p>
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Updated At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(blogData.updatedAt)}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/blogs')}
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
                : (isEditMode ? 'Save Changes' : 'Create Blog')
              }
            </button>
          )}
          {isViewMode && (
            <button
              type="button"
              onClick={() => navigate(`/blogs/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Blog
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
