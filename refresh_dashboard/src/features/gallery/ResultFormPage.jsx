import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ImageIcon, Type, FileText, Hash, Calendar, ToggleLeft, ToggleRight, Upload, X, User, Star, ShieldCheck } from 'lucide-react';
import { useGalleryResult, useCreateGalleryResult, useUpdateGalleryResult, useUploadResultImage, useGalleryTreatments } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:3000';

// Gender options
const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Prefer not to say' },
];

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.treatment_id) {
    errors.treatment_id = 'Please select a treatment';
  }

  if (!values.before_image) {
    errors.before_image = 'Before image is required';
  }

  if (!values.after_image) {
    errors.after_image = 'After image is required';
  }

  if (values.sort_order === '' || values.sort_order === null || values.sort_order === undefined) {
    errors.sort_order = 'Sort order is required';
  } else if (isNaN(values.sort_order) || Number(values.sort_order) < 0) {
    errors.sort_order = 'Sort order must be a valid positive number';
  }

  return errors;
};

export default function ResultFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const beforeFileInputRef = useRef(null);
  const afterFileInputRef = useRef(null);
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isViewOnlyRole = isProvider || isStaff;

  const initialTreatmentId = searchParams.get('treatment_id');

  // Force view mode for providers and staff, redirect if trying to add
  const requestedMode = searchParams.get('mode') || (id ? 'view' : 'add');
  const mode = isViewOnlyRole ? 'view' : requestedMode;

  if (isViewOnlyRole && !id) {
    navigate('/gallery/results');
    return null;
  }
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    treatment_id: initialTreatmentId || '',
    before_image: '',
    after_image: '',
    patient_name: '',
    patient_age: '',
    patient_gender: '',
    description: '',
    is_verified: false,
    is_featured: false,
    sort_order: '1',
    is_active: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [beforeImagePreview, setBeforeImagePreview] = useState(null);
  const [afterImagePreview, setAfterImagePreview] = useState(null);
  const [isDraggingBefore, setIsDraggingBefore] = useState(false);
  const [isDraggingAfter, setIsDraggingAfter] = useState(false);
  const [uploadingBefore, setUploadingBefore] = useState(false);
  const [uploadingAfter, setUploadingAfter] = useState(false);

  // Fetch treatments for dropdown
  const { data: treatmentsResponse } = useGalleryTreatments({ is_active: true, per_page: 100 });
  const treatments = treatmentsResponse?.data || [];

  // Fetch result data
  const { data: response, isLoading: isFetching, error: fetchError } = useGalleryResult(id);
  const resultData = response?.data;

  const { mutate: createResult, isPending: isCreating, error: createError } = useCreateGalleryResult();
  const { mutate: updateResult, isPending: isUpdating, error: updateError } = useUpdateGalleryResult();
  const { mutate: uploadImage } = useUploadResultImage();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (resultData && !isAddMode) {
      setFormData({
        treatment_id: resultData.treatment_id?.toString() || '',
        before_image: resultData.before_image || '',
        after_image: resultData.after_image || '',
        patient_name: resultData.patient_name || '',
        patient_age: resultData.patient_age?.toString() || '',
        patient_gender: resultData.patient_gender || '',
        description: resultData.description || '',
        is_verified: resultData.is_verified ?? false,
        is_featured: resultData.is_featured ?? false,
        sort_order: resultData.sort_order?.toString() || '1',
        is_active: resultData.is_active ?? true,
      });
      if (resultData.before_image) setBeforeImagePreview(resultData.before_image);
      if (resultData.after_image) setAfterImagePreview(resultData.after_image);
    }
  }, [resultData, isAddMode]);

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

  // Process image file for before/after
  const processImageFile = (file, type) => {
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, [`${type}_image`]: 'Please select an image file' }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, [`${type}_image`]: 'Image must be less than 5MB' }));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    if (type === 'before') {
      setBeforeImagePreview(previewUrl);
      setUploadingBefore(true);
    } else {
      setAfterImagePreview(previewUrl);
      setUploadingAfter(true);
    }
    setErrors((prev) => ({ ...prev, [`${type}_image`]: '' }));

    uploadImage(file, {
      onSuccess: (response) => {
        if (response.code === 200 && response.data?.[0]) {
          const imagePath = response.data[0];
          const fullImageUrl = `${UPLOAD_BASE_URL}/${imagePath}`;
          setFormData((prev) => ({ ...prev, [`${type}_image`]: fullImageUrl }));
        }
        if (type === 'before') setUploadingBefore(false);
        else setUploadingAfter(false);
      },
      onError: () => {
        setErrors((prev) => ({ ...prev, [`${type}_image`]: 'Failed to upload image' }));
        if (type === 'before') {
          setBeforeImagePreview(null);
          setUploadingBefore(false);
        } else {
          setAfterImagePreview(null);
          setUploadingAfter(false);
        }
      },
    });
  };

  // Drag and drop handlers
  const handleDragOver = (e) => { e.preventDefault(); e.stopPropagation(); };
  const handleDragEnter = (type) => (e) => { e.preventDefault(); e.stopPropagation(); type === 'before' ? setIsDraggingBefore(true) : setIsDraggingAfter(true); };
  const handleDragLeave = (type) => (e) => { e.preventDefault(); e.stopPropagation(); type === 'before' ? setIsDraggingBefore(false) : setIsDraggingAfter(false); };
  const handleDrop = (type) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    type === 'before' ? setIsDraggingBefore(false) : setIsDraggingAfter(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processImageFile(file, type);
  };

  const handleRemoveImage = (type) => () => {
    setFormData((prev) => ({ ...prev, [`${type}_image`]: '' }));
    if (type === 'before') {
      setBeforeImagePreview(null);
      if (beforeFileInputRef.current) beforeFileInputRef.current.value = '';
    } else {
      setAfterImagePreview(null);
      if (afterFileInputRef.current) afterFileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({ treatment_id: true, before_image: true, after_image: true, sort_order: true });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        treatment_id: Number(formData.treatment_id),
        before_image: formData.before_image,
        after_image: formData.after_image,
        is_verified: formData.is_verified,
        is_featured: formData.is_featured,
        sort_order: Number(formData.sort_order),
        is_active: formData.is_active,
        ...(formData.patient_name.trim() && { patient_name: formData.patient_name.trim() }),
        ...(formData.patient_age && { patient_age: Number(formData.patient_age) }),
        ...(formData.patient_gender && { patient_gender: formData.patient_gender }),
        ...(formData.description.trim() && { description: formData.description.trim() }),
      };

      if (isEditMode && resultData) {
        updateResult({ id: resultData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/gallery/results');
          },
        });
      } else {
        createResult(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/gallery/results');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Result';
      case 'view': return 'Result Details';
      default: return 'Add New Result';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the before & after images';
      case 'view': return 'View result details';
      default: return 'Create a new before & after result';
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

  if (id && !resultData && !isFetching) {
    return <ErrorMessage message="Result not found" />;
  }

  const isUploading = uploadingBefore || uploadingAfter;

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/gallery/results')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Results</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">{getPageTitle()}</h1>
        <p className="text-muted-foreground mt-1">{getPageSubtitle()}</p>
      </div>

      {/* Form Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 flex items-center gap-4 border-b border-border/50">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center">
            <ImageIcon className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? (resultData?.patient_name || 'Before & After Result') : 'Result Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${resultData?.id}` : 'Upload before and after images'}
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

          {/* Treatment Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Type className="h-4 w-4 text-muted-foreground" />
              Treatment
              {!isViewMode && <span className="text-destructive">*</span>}
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{resultData?.treatment?.name || '—'}</p>
              </div>
            ) : (
              <>
                <select
                  value={formData.treatment_id}
                  onChange={handleChange('treatment_id')}
                  onBlur={handleBlur('treatment_id')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.treatment_id && errors.treatment_id ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                >
                  <option value="">Select a treatment</option>
                  {treatments.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                {touched.treatment_id && errors.treatment_id && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.treatment_id}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Side-by-side Image Upload */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              Before & After Images
              {!isViewMode && <span className="text-destructive">*</span>}
            </label>
            {isViewMode ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground text-center">Before</p>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-border bg-muted">
                    {resultData?.before_image ? (
                      <img src={resultData.before_image} alt="Before" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="h-12 w-12 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground text-center">After</p>
                  <div className="aspect-[4/3] rounded-xl overflow-hidden border border-border bg-muted">
                    {resultData?.after_image ? (
                      <img src={resultData.after_image} alt="After" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="h-12 w-12 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {/* Before Image */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground text-center font-medium">Before</p>
                  {beforeImagePreview ? (
                    <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-border">
                      <img src={beforeImagePreview} alt="Before Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={handleRemoveImage('before')}
                        disabled={isPending || isUploading}
                        className="absolute top-2 right-2 h-6 w-6 rounded-full bg-destructive text-white flex items-center justify-center hover:bg-destructive/90 transition-colors shadow-md disabled:opacity-50"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      {uploadingBefore && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <LoadingSpinner size="sm" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      onClick={() => !(isPending || isUploading) && beforeFileInputRef.current?.click()}
                      onDragOver={handleDragOver}
                      onDragEnter={handleDragEnter('before')}
                      onDragLeave={handleDragLeave('before')}
                      onDrop={handleDrop('before')}
                      className={`aspect-[4/3] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${
                        isPending || isUploading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                      } ${
                        isDraggingBefore ? 'border-primary bg-primary/10' : errors.before_image ? 'border-destructive bg-destructive/5' : 'border-border hover:border-primary hover:bg-primary/5'
                      }`}
                    >
                      <Upload className={`h-8 w-8 ${isDraggingBefore ? 'text-primary' : 'text-muted-foreground'}`} />
                      <span className={`text-xs text-center px-2 ${isDraggingBefore ? 'text-primary' : 'text-muted-foreground'}`}>
                        {isDraggingBefore ? 'Drop here' : 'Upload before image'}
                      </span>
                    </div>
                  )}
                  <input ref={beforeFileInputRef} type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && processImageFile(e.target.files[0], 'before')} className="hidden" />
                  {errors.before_image && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.before_image}
                    </p>
                  )}
                </div>

                {/* After Image */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground text-center font-medium">After</p>
                  {afterImagePreview ? (
                    <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-border">
                      <img src={afterImagePreview} alt="After Preview" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={handleRemoveImage('after')}
                        disabled={isPending || isUploading}
                        className="absolute top-2 right-2 h-6 w-6 rounded-full bg-destructive text-white flex items-center justify-center hover:bg-destructive/90 transition-colors shadow-md disabled:opacity-50"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      {uploadingAfter && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <LoadingSpinner size="sm" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      onClick={() => !(isPending || isUploading) && afterFileInputRef.current?.click()}
                      onDragOver={handleDragOver}
                      onDragEnter={handleDragEnter('after')}
                      onDragLeave={handleDragLeave('after')}
                      onDrop={handleDrop('after')}
                      className={`aspect-[4/3] rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${
                        isPending || isUploading ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
                      } ${
                        isDraggingAfter ? 'border-primary bg-primary/10' : errors.after_image ? 'border-destructive bg-destructive/5' : 'border-border hover:border-primary hover:bg-primary/5'
                      }`}
                    >
                      <Upload className={`h-8 w-8 ${isDraggingAfter ? 'text-primary' : 'text-muted-foreground'}`} />
                      <span className={`text-xs text-center px-2 ${isDraggingAfter ? 'text-primary' : 'text-muted-foreground'}`}>
                        {isDraggingAfter ? 'Drop here' : 'Upload after image'}
                      </span>
                    </div>
                  )}
                  <input ref={afterFileInputRef} type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && processImageFile(e.target.files[0], 'after')} className="hidden" />
                  {errors.after_image && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.after_image}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Patient Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Patient Name */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <User className="h-4 w-4 text-muted-foreground" />
                Patient Name
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{resultData?.patient_name || '—'}</p>
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., Jane D."
                  value={formData.patient_name}
                  onChange={handleChange('patient_name')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>

            {/* Patient Age */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Hash className="h-4 w-4 text-muted-foreground" />
                Patient Age
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{resultData?.patient_age ? `${resultData.patient_age} years` : '—'}</p>
                </div>
              ) : (
                <input
                  type="number"
                  min="0"
                  max="120"
                  placeholder="Age"
                  value={formData.patient_age}
                  onChange={handleChange('patient_age')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>

            {/* Patient Gender */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <User className="h-4 w-4 text-muted-foreground" />
                Gender
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground capitalize">{resultData?.patient_gender || '—'}</p>
                </div>
              ) : (
                <select
                  value={formData.patient_gender}
                  onChange={handleChange('patient_gender')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {GENDER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Description
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-4 min-h-[80px]">
                <p className="text-sm text-foreground whitespace-pre-wrap">{resultData?.description || '—'}</p>
              </div>
            ) : (
              <textarea
                placeholder="Describe the results (e.g., timeline, treatment details)"
                value={formData.description}
                onChange={handleChange('description')}
                disabled={isPending}
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            )}
          </div>

          {/* Toggles Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Is Verified */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                Verified Result
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    resultData?.is_verified ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {resultData?.is_verified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, is_verified: !prev.is_verified }))}
                  disabled={isPending}
                  className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    formData.is_verified ? 'border-blue-300 bg-blue-50/50' : 'border-border'
                  }`}
                >
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${formData.is_verified ? 'bg-blue-500' : 'bg-gray-300'}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${formData.is_verified ? 'translate-x-6' : 'translate-x-1'}`} />
                  </div>
                  <span className={`font-medium ${formData.is_verified ? 'text-blue-700' : 'text-muted-foreground'}`}>
                    {formData.is_verified ? 'Verified' : 'Not Verified'}
                  </span>
                </button>
              )}
            </div>

            {/* Is Featured */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Star className="h-4 w-4 text-muted-foreground" />
                Featured Result
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    resultData?.is_featured ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {resultData?.is_featured ? 'Featured' : 'Not Featured'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, is_featured: !prev.is_featured }))}
                  disabled={isPending}
                  className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    formData.is_featured ? 'border-yellow-300 bg-yellow-50/50' : 'border-border'
                  }`}
                >
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${formData.is_featured ? 'bg-yellow-500' : 'bg-gray-300'}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${formData.is_featured ? 'translate-x-6' : 'translate-x-1'}`} />
                  </div>
                  <span className={`font-medium ${formData.is_featured ? 'text-yellow-700' : 'text-muted-foreground'}`}>
                    {formData.is_featured ? 'Featured' : 'Not Featured'}
                  </span>
                </button>
              )}
            </div>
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
                <p className="text-sm text-foreground font-mono">{resultData?.sort_order || '—'}</p>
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

          {/* View Mode: Status & Timestamps */}
          {isViewMode && resultData && (
            <>
              {/* Status */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Status
                </label>
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                    resultData.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                  }`}>
                    {resultData.is_active ? 'Active' : 'Inactive'}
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
                    {formatDate(resultData.createdAt)}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Calendar className="h-3 w-3" />
                    Updated At
                  </label>
                  <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                    {formatDate(resultData.updatedAt)}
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
            onClick={() => navigate('/gallery/results')}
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
              {isPending ? (isEditMode ? 'Saving...' : 'Creating...') : (isEditMode ? 'Save Changes' : 'Create Result')}
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <button
              type="button"
              onClick={() => navigate(`/gallery/results/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Result
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
