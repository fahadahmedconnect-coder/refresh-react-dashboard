import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Pill, Type, FileText, DollarSign, Image, Calendar, ToggleLeft, ToggleRight, Upload, X, ClipboardList, Hash, Package, Snowflake, FlaskConical, RefreshCw, Tag, Check, Search, ChevronDown, HelpCircle, Loader2, ArrowUpDown } from 'lucide-react';
import { useMedications, useCreateMedication, useUpdateMedication, useUploadImage } from './hooks';
import { useSearchAllTags } from '@/features/recommendation-quiz/hooks';
import { usePharmetikaProducts } from '@/features/pharmetika-products/hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

const UPLOAD_BASE_URL = import.meta.env.VITE_UPLOAD_URL || 'http://localhost:3000';

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Medication name is required';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (values.name.trim().length > 100) {
    errors.name = 'Name must be less than 100 characters';
  }

  if (!values.price) {
    errors.price = 'Price is required';
  } else if (isNaN(values.price) || Number(values.price) < 0) {
    errors.price = 'Price must be a valid positive number';
  }

  // Pharmetika fields validation
  if (!values.pharmacy_product_identifier.trim()) {
    errors.pharmacy_product_identifier = 'Pharmacy Product Identifier is required';
  }

  if (!values.unit_of_measure.trim()) {
    errors.unit_of_measure = 'Unit of Measure is required';
  }

  if (!values.unit_of_measure_code.trim()) {
    errors.unit_of_measure_code = 'Unit Code is required';
  }

  return errors;
};

export default function MedicationFormPage() {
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
    navigate('/medications');
    return null;
  }
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    name: '',
    price: '',
    description: '',
    instruction: '',
    image_url: '',
    status: 1,
    is_popular: false,
    sort_order: '',
    // Pharmetika fields
    pharmacy_product_identifier: '',
    unit_of_measure: '',
    unit_of_measure_code: '',
    requires_cold_pack: false,
    require_reason_for_compounding: false,
    pharmetika_product_id: null,
    // Recommendation tags
    recommendation_tags: [],
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [imagePreview, setImagePreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [tagSearch, setTagSearch] = useState('');
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false);
  const tagDropdownRef = useRef(null);
  const [pharmetikaSearch, setPharmetikaSearch] = useState('');
  const [pharmetikaDropdownOpen, setPharmetikaDropdownOpen] = useState(false);
  const pharmetikaDropdownRef = useRef(null);

  // Debounce the tag search for server-side API call
  const debouncedTagSearch = useDebounce(tagSearch, 300);
  // Debounce Pharmetika search
  const debouncedPharmetikaSearch = useDebounce(pharmetikaSearch, 300);

  // Fetch medication data by ID
  const { data: response, isLoading: isFetching, error: fetchError } = useMedications(id ? { id } : {});
  const medicationData = id ? (Array.isArray(response?.data) ? response?.data?.[0] : response?.data) : null;

  const { mutate: createMedication, isPending: isCreating, error: createError } = useCreateMedication();
  const { mutate: updateMedication, isPending: isUpdating, error: updateError } = useUpdateMedication();
  const { mutate: uploadImage, isPending: isUploading } = useUploadImage();
  const { data: tagsResponse, isFetching: isSearchingTags } = useSearchAllTags(debouncedTagSearch);
  // Handle different API response structures
  // Handle different API response structures (data.rows or data array)
  const availableTags = tagsResponse?.data?.rows || tagsResponse?.data || (Array.isArray(tagsResponse) ? tagsResponse : []);

  // Fetch Pharmetika products with server-side search
  const pharmetikaParams = { is_active: true };
  if (debouncedPharmetikaSearch) {
    pharmetikaParams.search = debouncedPharmetikaSearch;
  }
  const { data: pharmetikaResponse, isFetching: isFetchingPharmetika } = usePharmetikaProducts(pharmetikaParams);
  const pharmetikaProducts = pharmetikaResponse?.data || [];

  // Selected Pharmetika product
  const selectedPharmetikaProduct = formData.pharmetika_product_id
    ? pharmetikaProducts.find(p => p.id === formData.pharmetika_product_id)
    : null;

  // Pharmetika products - server-side search handles filtering, just limit display
  const filteredPharmetikaProducts = useMemo(() => {
    return pharmetikaProducts.slice(0, 20);
  }, [pharmetikaProducts]);

  // Filter tags - exclude already selected (search is now server-side)
  const filteredTags = useMemo(() => {
    return availableTags
      .filter(tagObj => !formData.recommendation_tags?.includes(tagObj.name))
      .slice(0, 10);
  }, [availableTags, formData.recommendation_tags]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (tagDropdownRef.current && !tagDropdownRef.current.contains(e.target)) {
        setTagDropdownOpen(false);
      }
      if (pharmetikaDropdownRef.current && !pharmetikaDropdownRef.current.contains(e.target)) {
        setPharmetikaDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (medicationData && !isAddMode) {
      setFormData({
        name: medicationData.name || '',
        price: medicationData.price?.toString() || '',
        description: medicationData.description || '',
        instruction: medicationData.instruction || '',
        image_url: medicationData.image_url || '',
        status: medicationData.status ?? 1,
        is_popular: medicationData.is_popular ?? false,
        sort_order: medicationData.sort_order?.toString() || '',
        // Pharmetika fields
        pharmacy_product_identifier: medicationData.pharmacy_product_identifier || '',
        unit_of_measure: medicationData.unit_of_measure || '',
        unit_of_measure_code: medicationData.unit_of_measure_code || '',
        requires_cold_pack: medicationData.requires_cold_pack ?? false,
        require_reason_for_compounding: medicationData.require_reason_for_compounding ?? false,
        pharmetika_product_id: medicationData.pharmetika_product_id || null,
        // Recommendation tags
        recommendation_tags: medicationData.recommendation_tags || [],
      });
      // Set image preview from existing URL
      if (medicationData.image_url) {
        setImagePreview(medicationData.image_url);
      }
    }
  }, [medicationData, isAddMode]);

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
    setTouched({ name: true, price: true, description: true, instruction: true, image_url: true, pharmacy_product_identifier: true, unit_of_measure: true, unit_of_measure_code: true });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        name: formData.name.trim(),
        price: Number(formData.price),
        location_id: null,
        ...(formData.description.trim() && { description: formData.description.trim() }),
        ...(formData.instruction.trim() && { instruction: formData.instruction.trim() }),
        ...(formData.image_url.trim() && { image_url: formData.image_url.trim() }),
        // Pharmetika fields
        ...(formData.pharmacy_product_identifier.trim() && { pharmacy_product_identifier: formData.pharmacy_product_identifier.trim() }),
        ...(formData.unit_of_measure.trim() && { unit_of_measure: formData.unit_of_measure.trim() }),
        ...(formData.unit_of_measure_code.trim() && { unit_of_measure_code: formData.unit_of_measure_code.trim() }),
        requires_cold_pack: formData.requires_cold_pack,
        require_reason_for_compounding: formData.require_reason_for_compounding,
        pharmetika_product_id: formData.pharmetika_product_id || null,
        is_popular: formData.is_popular,
        ...(formData.sort_order && { sort_order: Number(formData.sort_order) }),
        // Recommendation tags
        recommendation_tags: formData.recommendation_tags || [],
      };

      if (isEditMode && medicationData) {
        updateMedication({ id: medicationData.id, ...payload, status: formData.status, is_popular: formData.is_popular, ...(formData.sort_order && { sort_order: Number(formData.sort_order) }) }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/medications');
          },
        });
      } else {
        createMedication(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/medications');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Medication';
      case 'view': return 'Medication Details';
      default: return 'Add New Medication';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the medication information below';
      case 'view': return 'View medication details';
      default: return 'Create a new medication entry';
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

  const formatPrice = (price) => {
    if (price === null || price === undefined) return '—';
    return `$${Number(price).toFixed(2)}`;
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

  if (id && !medicationData && !isFetching) {
    return <ErrorMessage message="Medication not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/medications')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Medications</span>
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
            {isViewMode && medicationData?.image_url ? (
              <img src={medicationData.image_url} alt={medicationData.name} className="h-full w-full object-cover" />
            ) : (
              <Pill className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? medicationData?.name : 'Medication Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${medicationData?.id}` : 'Enter the medication details'}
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
              Medication Name
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{medicationData?.name || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter medication name"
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

          {/* Price Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              Price
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{formatPrice(medicationData?.price)}</p>
              </div>
            ) : (
              <>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Enter price"
                  value={formData.price}
                  onChange={handleChange('price')}
                  onBlur={handleBlur('price')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.price && errors.price ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.price && errors.price && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.price}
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
                <p className="text-sm text-foreground whitespace-pre-wrap">{medicationData?.description || '—'}</p>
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

          {/* Instruction Field - Hidden */}
          <div className="space-y-2 hidden">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <ClipboardList className="h-4 w-4 text-muted-foreground" />
              Instructions
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-4 min-h-[100px]">
                <p className="text-sm text-foreground whitespace-pre-wrap">{medicationData?.instruction || '—'}</p>
              </div>
            ) : (
              <textarea
                placeholder="Enter usage instructions (e.g., dosage, storage, administration)"
                value={formData.instruction}
                onChange={handleChange('instruction')}
                disabled={isPending || isUploading}
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none"
              />
            )}
          </div>

          {/* Image Upload Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Image className="h-4 w-4 text-muted-foreground" />
              Medication Image
              <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {medicationData?.image_url ? (
                  <div className="space-y-2">
                    <img
                      src={medicationData.image_url}
                      alt={medicationData.name}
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

          {/* Pharmetika Integration Section */}
          <div className="pt-4 border-t border-border/50">
            <div className="flex items-center gap-2 mb-2">
              <RefreshCw className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Pharmetika Integration</h3>
              {isViewMode && medicationData?.is_synced_from_pharmetika && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                  Synced from Pharmetika
                </span>
              )}
            </div>
            {!isViewMode && (
              <p className="text-xs text-muted-foreground mb-4">
                Link to a Pharmetika product or enter values manually.
              </p>
            )}

            {/* Pharmetika Product Dropdown */}
            <div className="space-y-2 mb-4">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Package className="h-4 w-4 text-muted-foreground" />
                Pharmetika Product
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  {medicationData?.pharmetika_product ? (
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-green-100 flex items-center justify-center">
                        <Package className="h-4 w-4 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{medicationData.pharmetika_product.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">{medicationData.pharmetika_product.identifier}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Not linked</p>
                  )}
                </div>
              ) : (
                <div className="relative" ref={pharmetikaDropdownRef}>
                  <div
                    onClick={() => !isPending && setPharmetikaDropdownOpen(!pharmetikaDropdownOpen)}
                    className={`w-full h-12 px-4 rounded-xl border bg-background flex items-center justify-between cursor-pointer transition-all ${
                      isPending ? 'opacity-60 cursor-not-allowed' : 'hover:border-primary'
                    } ${formData.pharmetika_product_id ? 'border-green-300 bg-green-50/50' : 'border-border'}`}
                  >
                    {selectedPharmetikaProduct ? (
                      <div className="flex items-center gap-3">
                        <div className="h-7 w-7 rounded-lg bg-green-100 flex items-center justify-center">
                          <Package className="h-4 w-4 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{selectedPharmetikaProduct.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{selectedPharmetikaProduct.identifier}</p>
                        </div>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">Select a Pharmetika product...</span>
                    )}
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${pharmetikaDropdownOpen ? 'rotate-180' : ''}`} />
                  </div>

                  {pharmetikaDropdownOpen && (
                    <div className="absolute z-20 w-full mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden">
                      {/* Search */}
                      <div className="p-2 border-b border-border">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <input
                            type="text"
                            value={pharmetikaSearch}
                            onChange={(e) => setPharmetikaSearch(e.target.value)}
                            placeholder="Search by name or identifier..."
                            autoFocus
                            className="w-full h-9 pl-9 pr-9 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                          />
                          {isFetchingPharmetika ? (
                            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
                          ) : pharmetikaSearch && (
                            <button
                              type="button"
                              onClick={() => setPharmetikaSearch('')}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      {/* Clear option */}
                      {formData.pharmetika_product_id && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormData(prev => ({ ...prev, pharmetika_product_id: null }));
                            setPharmetikaDropdownOpen(false);
                            setPharmetikaSearch('');
                          }}
                          className="w-full px-4 py-2.5 flex items-center gap-2 text-left text-sm text-muted-foreground hover:bg-muted transition-colors border-b border-border"
                        >
                          <X className="h-4 w-4" />
                          Clear selection
                        </button>
                      )}
                      {/* Options */}
                      <div className="max-h-[280px] overflow-y-auto">
                        {isFetchingPharmetika && !filteredPharmetikaProducts.length ? (
                          <div className="px-4 py-6 flex items-center justify-center">
                            <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
                          </div>
                        ) : filteredPharmetikaProducts.length > 0 ? (
                          filteredPharmetikaProducts.map((product) => (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => {
                                setFormData(prev => ({
                                  ...prev,
                                  pharmetika_product_id: product.id,
                                  // Auto-fill related fields
                                  pharmacy_product_identifier: product.identifier || prev.pharmacy_product_identifier,
                                  unit_of_measure: product.unit_of_measure || prev.unit_of_measure,
                                  unit_of_measure_code: product.unit_of_measure_code || prev.unit_of_measure_code,
                                  requires_cold_pack: product.requires_cold_pack ?? prev.requires_cold_pack,
                                  require_reason_for_compounding: product.require_reason_for_compounding ?? prev.require_reason_for_compounding,
                                }));
                                setPharmetikaDropdownOpen(false);
                                setPharmetikaSearch('');
                              }}
                              className="w-full px-4 py-3 flex items-center gap-3 hover:bg-muted text-left transition-colors"
                            >
                              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                                <Package className="h-4 w-4 text-primary" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground truncate">{product.name}</p>
                                <p className="text-xs text-muted-foreground font-mono">{product.identifier}</p>
                              </div>
                              {formData.pharmetika_product_id === product.id && (
                                <Check className="h-4 w-4 text-primary shrink-0" />
                              )}
                            </button>
                          ))
                        ) : (
                          <div className="px-4 py-6 text-sm text-muted-foreground text-center">
                            {pharmetikaSearch ? `No products found for "${pharmetikaSearch}"` : 'No products available'}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Select a product to auto-fill Pharmetika details. Required for pharmacy orders.
              </p>
            </div>

            {/* Pharmacy Product Identifier */}
            <div className="space-y-2 mb-4">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Hash className="h-4 w-4 text-muted-foreground" />
                Pharmacy Product Identifier
                {!isViewMode && <span className="text-destructive">*</span>}
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground font-mono">{medicationData?.pharmacy_product_identifier || '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="e.g., SEMA-25-INJ"
                    value={formData.pharmacy_product_identifier}
                    onChange={handleChange('pharmacy_product_identifier')}
                    onBlur={handleBlur('pharmacy_product_identifier')}
                    disabled={isPending}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.pharmacy_product_identifier && errors.pharmacy_product_identifier ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.pharmacy_product_identifier && errors.pharmacy_product_identifier && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.pharmacy_product_identifier}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Unit of Measure fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              {/* Unit of Measure */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Package className="h-4 w-4 text-muted-foreground" />
                  Unit of Measure
                  {!isViewMode && <span className="text-destructive">*</span>}
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground">{medicationData?.unit_of_measure || '—'}</p>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="e.g., Each, Bottle, Vial"
                      value={formData.unit_of_measure}
                      onChange={handleChange('unit_of_measure')}
                      onBlur={handleBlur('unit_of_measure')}
                      disabled={isPending}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.unit_of_measure && errors.unit_of_measure ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.unit_of_measure && errors.unit_of_measure && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.unit_of_measure}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Unit of Measure Code */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  Unit Code
                  {!isViewMode && <span className="text-destructive">*</span>}
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground font-mono">{medicationData?.unit_of_measure_code || '—'}</p>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="e.g., EA, BTL, VL"
                      value={formData.unit_of_measure_code}
                      onChange={handleChange('unit_of_measure_code')}
                      onBlur={handleBlur('unit_of_measure_code')}
                      disabled={isPending}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.unit_of_measure_code && errors.unit_of_measure_code ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.unit_of_measure_code && errors.unit_of_measure_code && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.unit_of_measure_code}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Boolean Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Requires Cold Pack */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Snowflake className="h-4 w-4 text-muted-foreground" />
                  Requires Cold Pack
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      medicationData?.requires_cold_pack
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {medicationData?.requires_cold_pack ? 'Yes' : 'No'}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, requires_cold_pack: !prev.requires_cold_pack }))}
                    disabled={isPending}
                    className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      formData.requires_cold_pack ? 'border-blue-300 bg-blue-50/50' : 'border-border'
                    }`}
                  >
                    <div className={`relative w-11 h-6 rounded-full transition-colors ${
                      formData.requires_cold_pack ? 'bg-blue-500' : 'bg-gray-300'
                    }`}>
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                        formData.requires_cold_pack ? 'translate-x-6' : 'translate-x-1'
                      }`} />
                    </div>
                    <span className={`font-medium ${formData.requires_cold_pack ? 'text-blue-700' : 'text-muted-foreground'}`}>
                      {formData.requires_cold_pack ? 'Yes' : 'No'}
                    </span>
                  </button>
                )}
              </div>

              {/* Require Reason for Compounding */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <FlaskConical className="h-4 w-4 text-muted-foreground" />
                  Require Compounding Reason
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      medicationData?.require_reason_for_compounding
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {medicationData?.require_reason_for_compounding ? 'Yes' : 'No'}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, require_reason_for_compounding: !prev.require_reason_for_compounding }))}
                    disabled={isPending}
                    className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      formData.require_reason_for_compounding ? 'border-amber-300 bg-amber-50/50' : 'border-border'
                    }`}
                  >
                    <div className={`relative w-11 h-6 rounded-full transition-colors ${
                      formData.require_reason_for_compounding ? 'bg-amber-500' : 'bg-gray-300'
                    }`}>
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                        formData.require_reason_for_compounding ? 'translate-x-6' : 'translate-x-1'
                      }`} />
                    </div>
                    <span className={`font-medium ${formData.require_reason_for_compounding ? 'text-amber-700' : 'text-muted-foreground'}`}>
                      {formData.require_reason_for_compounding ? 'Yes' : 'No'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Recommendation Tags Section */}
          <div className="space-y-4 pt-4 border-t border-border/50">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-medium text-foreground">Recommendation Tags</h3>
              <span className="text-xs text-muted-foreground">(for quiz-based recommendations)</span>
            </div>

            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                {formData.recommendation_tags?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {formData.recommendation_tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">No tags assigned</span>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {/* Searchable Tag Dropdown */}
                <div className="relative" ref={tagDropdownRef}>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={tagSearch}
                      onChange={(e) => {
                        setTagSearch(e.target.value);
                        setTagDropdownOpen(true);
                      }}
                      onFocus={() => setTagDropdownOpen(true)}
                      placeholder="Search tags..."
                      disabled={isPending}
                      className="w-full h-11 pl-10 pr-10 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    {isSearchingTags ? (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <ChevronDown className={`h-4 w-4 transition-transform ${tagDropdownOpen ? 'rotate-180' : ''}`} />
                      </button>
                    )}
                  </div>

                  {/* Dropdown List */}
                  {tagDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden">
                      {filteredTags.length > 0 ? (
                        <ul className="py-1 max-h-[200px] overflow-y-auto">
                          {filteredTags.map((tagObj) => (
                            <li key={tagObj.id}>
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData(prev => ({
                                    ...prev,
                                    recommendation_tags: [...(prev.recommendation_tags || []), tagObj.name],
                                  }));
                                  setTagSearch('');
                                  setTagDropdownOpen(false);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm hover:bg-muted flex items-center justify-between group"
                              >
                                <div>
                                  <span className="font-medium text-foreground">{tagObj.label || tagObj.name}</span>
                                  {tagObj.category && (
                                    <span className="ml-2 text-xs text-muted-foreground">({tagObj.category})</span>
                                  )}
                                </div>
                                <span className="text-xs text-muted-foreground font-mono">{tagObj.name}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="px-4 py-3 text-sm text-muted-foreground">
                          {isSearchingTags ? 'Searching...' : (tagSearch ? `No tags found for "${tagSearch}"` : 'No tags available')}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Selected Tags */}
                {formData.recommendation_tags?.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-border bg-muted/30">
                    {formData.recommendation_tags.map((tag, idx) => {
                      const tagObj = availableTags.find(t => t.name === tag);
                      return (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-sm font-medium"
                        >
                          {tagObj?.label || tag}
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                recommendation_tags: prev.recommendation_tags.filter((_, i) => i !== idx),
                              }));
                            }}
                            className="hover:opacity-70 transition-opacity"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground p-3 rounded-xl border border-dashed border-border">
                    No tags selected. Search and select tags above to enable quiz-based recommendations.
                  </p>
                )}

                {availableTags.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No recommendation tags available. Create tags in the Recommendation Quiz section.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Status Field - Only in Edit Mode */}
          {isEditMode && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                {formData.status === 1 ? (
                  <ToggleRight className="h-4 w-4 text-muted-foreground" />
                ) : (
                  <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                )}
                Status
              </label>
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, status: prev.status === 1 ? 0 : 1 }))}
                disabled={isPending}
                className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                  formData.status === 1 ? 'border-green-300 bg-green-50/50' : 'border-border'
                }`}
              >
                <div className={`relative w-11 h-6 rounded-full transition-colors ${
                  formData.status === 1 ? 'bg-green-500' : 'bg-gray-300'
                }`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                    formData.status === 1 ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </div>
                <span className={`font-medium ${formData.status === 1 ? 'text-green-700' : 'text-muted-foreground'}`}>
                  {formData.status === 1 ? 'Active' : 'Inactive'}
                </span>
              </button>
            </div>
          )}

          {/* Sort Order & Is Popular Fields - Edit/Add Mode */}
          {!isViewMode && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Sort Order */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                  Sort Order
                  <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g., 1, 2, 3..."
                  value={formData.sort_order}
                  onChange={handleChange('sort_order')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
                <p className="text-xs text-muted-foreground">Lower numbers appear first</p>
              </div>

              {/* Is Popular */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  {formData.is_popular ? (
                    <ToggleRight className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                  )}
                  Popular Medication
                </label>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, is_popular: !prev.is_popular }))}
                  disabled={isPending}
                  className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    formData.is_popular ? 'border-amber-300 bg-amber-50/50' : 'border-border'
                  }`}
                >
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${
                    formData.is_popular ? 'bg-amber-500' : 'bg-gray-300'
                  }`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      formData.is_popular ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className={`font-medium ${formData.is_popular ? 'text-amber-700' : 'text-muted-foreground'}`}>
                    {formData.is_popular ? 'Popular' : 'Not Popular'}
                  </span>
                </button>
                <p className="text-xs text-muted-foreground">Feature this medication prominently</p>
              </div>
            </div>
          )}

          {/* View Mode: Status & Timestamps */}
          {isViewMode && medicationData && (
            <>
              {/* Status, Popular & Sort Order */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </label>
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      medicationData.status === 1
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {medicationData.status === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Popular
                  </label>
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                      medicationData.is_popular
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {medicationData.is_popular ? 'Popular' : 'Not Popular'}
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <ArrowUpDown className="h-3 w-3" />
                    Sort Order
                  </label>
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className="text-sm font-medium text-foreground">
                      {medicationData.sort_order ?? '—'}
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
                    {formatDate(medicationData.createdAt)}
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Calendar className="h-3 w-3" />
                    Updated At
                  </label>
                  <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                    {formatDate(medicationData.updatedAt)}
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
            onClick={() => navigate('/medications')}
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
                : (isEditMode ? 'Save Changes' : 'Create Medication')
              }
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <>
              <button
                type="button"
                onClick={() => navigate(`/medications/${id}/questions`)}
                className="flex items-center justify-center gap-2 flex-1 h-11 rounded-xl border border-primary text-primary text-sm font-medium hover:bg-primary/5 transition-colors"
              >
                <HelpCircle className="h-4 w-4" />
                Manage Questions
              </button>
              <button
                type="button"
                onClick={() => navigate(`/medications/${id}?mode=edit`)}
                className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
              >
                Edit Medication
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
