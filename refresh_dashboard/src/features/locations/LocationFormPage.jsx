import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Type, MapPinned, QrCode, Award, Calendar, RefreshCw, Download, CreditCard, Key, ToggleLeft, ToggleRight, Building, Hash, Fingerprint } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useLocations, useCreateLocation, useUpdateLocation } from './hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Generate UUID
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.name.trim()) {
    errors.name = 'Location name is required';
  } else if (values.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  } else if (values.name.trim().length > 100) {
    errors.name = 'Name must be less than 100 characters';
  }

  if (!values.address.trim()) {
    errors.address = 'Address is required';
  } else if (values.address.trim().length < 10) {
    errors.address = 'Address must be at least 10 characters';
  }

  if (!values.scan_qr_value.trim()) {
    errors.scan_qr_value = 'QR code value is required';
  }

  if (!values.scan_points || values.scan_points < 1) {
    errors.scan_points = 'Scan points must be at least 1';
  }

  // Pharmetika fields validation
  if (!values.pharmetika_pharmacy_id) {
    errors.pharmetika_pharmacy_id = 'Pharmacy ID is required';
  }

  if (!values.ncpdp_id.trim()) {
    errors.ncpdp_id = 'NCPDP ID is required';
  }

  if (!values.brand_identifier.trim()) {
    errors.brand_identifier = 'Brand Identifier is required';
  }

  return errors;
};

export default function LocationFormPage() {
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
    navigate('/locations');
    return null;
  }
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    scan_qr_value: generateUUID(),
    scan_points: 10,
    pharmetika_pharmacy_id: '',
    ncpdp_id: '',
    brand_identifier: '',
    payrix_merchant_id: '',
    payrix_api_key: '',
    payrix_enabled: false,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Fetch locations to get the current location data
  const { data: response, isLoading: isFetching, error: fetchError } = useLocations();
  const locationData = id ? response?.data?.find(l => l.id === parseInt(id)) : null;

  const { mutate: createLocation, isPending: isCreating, error: createError } = useCreateLocation();
  const { mutate: updateLocation, isPending: isUpdating, error: updateError } = useUpdateLocation();

  const isPending = isCreating || isUpdating;
  const apiError = createError || updateError;

  useEffect(() => {
    if (locationData && !isAddMode) {
      setFormData({
        name: locationData.name || '',
        address: locationData.address || '',
        city: locationData.city || '',
        state: locationData.state || '',
        postal_code: locationData.postal_code || '',
        scan_qr_value: locationData.scan_qr_value || '',
        scan_points: locationData.scan_points || 10,
        pharmetika_pharmacy_id: locationData.pharmetika_pharmacy_id || '',
        ncpdp_id: locationData.ncpdp_id || '',
        brand_identifier: locationData.brand_identifier || '',
        payrix_merchant_id: locationData.payrix_merchant_id || '',
        payrix_api_key: locationData.payrix_api_key || '',
        payrix_enabled: locationData.payrix_enabled || false,
      });
    }
  }, [locationData, isAddMode]);

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'checkbox'
      ? e.target.checked
      : e.target.type === 'number'
        ? Number(e.target.value)
        : e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleToggle = (field) => () => {
    setFormData((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleBlur = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldErrors = validateForm(formData);
    if (fieldErrors[field]) {
      setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] }));
    }
  };

  const regenerateQR = () => {
    setFormData((prev) => ({ ...prev, scan_qr_value: generateUUID() }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({ name: true, address: true, scan_qr_value: true, scan_points: true, pharmetika_pharmacy_id: true, ncpdp_id: true, brand_identifier: true });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        name: formData.name.trim(),
        address: formData.address.trim(),
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        postal_code: formData.postal_code.trim() || null,
        scan_qr_value: formData.scan_qr_value.trim(),
        scan_points: Number(formData.scan_points),
        pharmetika_pharmacy_id: formData.pharmetika_pharmacy_id ? Number(formData.pharmetika_pharmacy_id) : null,
        ncpdp_id: formData.ncpdp_id.trim() || null,
        brand_identifier: formData.brand_identifier.trim() || null,
        payrix_merchant_id: formData.payrix_merchant_id.trim() || null,
        payrix_enabled: formData.payrix_enabled,
      };

      // Only include API key when creating (not when updating)
      if (!isEditMode) {
        payload.payrix_api_key = formData.payrix_api_key.trim() || null;
      }

      if (isEditMode && locationData) {
        updateLocation({ id: locationData.id, ...payload }, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/locations');
          },
        });
      } else {
        createLocation(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/locations');
          },
        });
      }
    }
  };

  const getPageTitle = () => {
    switch (mode) {
      case 'edit': return 'Edit Location';
      case 'view': return 'Location Details';
      default: return 'Add New Location';
    }
  };

  const getPageSubtitle = () => {
    switch (mode) {
      case 'edit': return 'Update the location information below';
      case 'view': return 'View location details';
      default: return 'Create a new clinic location';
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

  if (id && !locationData && !isFetching) {
    return <ErrorMessage message="Location not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/locations')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Locations</span>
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
            <MapPin className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? locationData?.name : 'Location Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${locationData?.id}` : 'Enter the location details'}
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
              Location Name
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{locationData?.name || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Enter location name"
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

          {/* Address Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <MapPinned className="h-4 w-4 text-muted-foreground" />
              Street Address
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{locationData?.address || '—'}</p>
              </div>
            ) : (
              <>
                <textarea
                  placeholder="Enter street address"
                  value={formData.address}
                  onChange={handleChange('address')}
                  onBlur={handleBlur('address')}
                  disabled={isPending}
                  rows={2}
                  className={`w-full rounded-xl border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none ${
                    touched.address && errors.address ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.address && errors.address && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.address}
                  </p>
                )}
              </>
            )}
          </div>

          {/* City, State, Postal Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* City */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Building className="h-4 w-4 text-muted-foreground" />
                City
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{locationData?.city || '—'}</p>
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., Miami"
                  value={formData.city}
                  onChange={handleChange('city')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>

            {/* State */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                State
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{locationData?.state || '—'}</p>
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., FL"
                  value={formData.state}
                  onChange={handleChange('state')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>

            {/* Postal Code */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Hash className="h-4 w-4 text-muted-foreground" />
                Postal Code
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{locationData?.postal_code || '—'}</p>
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="e.g., 33101"
                  value={formData.postal_code}
                  onChange={handleChange('postal_code')}
                  disabled={isPending}
                  className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                />
              )}
            </div>
          </div>

          {/* View Mode: QR Code Display */}
          {isViewMode && locationData?.scan_qr_value && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <QrCode className="h-4 w-4 text-muted-foreground" />
                QR Code
              </label>
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                {/* QR Code Image */}
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-border/50">
                  <QRCodeSVG
                    id="location-qr-code"
                    value={locationData.scan_qr_value}
                    size={180}
                    level="H"
                    includeMargin={true}
                  />
                </div>
                {/* QR Code Info */}
                <div className="flex-1 space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">QR Value</p>
                    <p className="text-sm text-foreground font-mono bg-muted/30 rounded-lg px-3 py-2 break-all">
                      {locationData.scan_qr_value}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Scan Points</p>
                    <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                      <span className="inline-flex items-center gap-1.5">
                        <Award className="h-4 w-4 text-green-600" />
                        <span className="font-semibold text-green-600">{locationData.scan_points}</span> points per scan
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const svg = document.getElementById('location-qr-code');
                      const svgData = new XMLSerializer().serializeToString(svg);
                      const canvas = document.createElement('canvas');
                      const ctx = canvas.getContext('2d');
                      const img = new Image();
                      img.onload = () => {
                        canvas.width = img.width;
                        canvas.height = img.height;
                        ctx.fillStyle = 'white';
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        ctx.drawImage(img, 0, 0);
                        const link = document.createElement('a');
                        link.download = `${locationData.name.replace(/\s+/g, '-').toLowerCase()}-qr-code.png`;
                        link.href = canvas.toDataURL('image/png');
                        link.click();
                      };
                      img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    Download QR Code
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Edit/Add Mode: QR Value & Scan Points */}
          {!isViewMode && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* QR Code Value */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <QrCode className="h-4 w-4 text-muted-foreground" />
                  QR Code Value
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="QR code value"
                    value={formData.scan_qr_value}
                    onChange={handleChange('scan_qr_value')}
                    onBlur={handleBlur('scan_qr_value')}
                    disabled={isPending}
                    className={`flex-1 rounded-xl border bg-background h-12 px-4 text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.scan_qr_value && errors.scan_qr_value ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={regenerateQR}
                    disabled={isPending}
                    className="h-12 px-4 rounded-xl border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-50"
                    title="Generate new QR value"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
                {touched.scan_qr_value && errors.scan_qr_value && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.scan_qr_value}
                  </p>
                )}
              </div>

              {/* Scan Points */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Award className="h-4 w-4 text-muted-foreground" />
                  Scan Points
                </label>
                <input
                  type="number"
                  placeholder="Points per scan"
                  value={formData.scan_points}
                  onChange={handleChange('scan_points')}
                  onBlur={handleBlur('scan_points')}
                  disabled={isPending}
                  min="1"
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.scan_points && errors.scan_points ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.scan_points && errors.scan_points && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.scan_points}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Pharmetika Settings Section */}
          <div className="pt-6 border-t border-border/50 space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                <Fingerprint className="h-5 w-5 text-indigo-500" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Pharmetika Integration</h3>
                <p className="text-sm text-muted-foreground">Configure pharmacy integration settings</p>
              </div>
            </div>
            {!isViewMode && (
              <p className="text-xs text-muted-foreground bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
                These values must be obtained from Pharmetika system when adding locations manually.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Pharmetika Pharmacy ID */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  Pharmacy ID
                  {!isViewMode && <span className="text-destructive">*</span>}
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground font-mono">
                      {locationData?.pharmetika_pharmacy_id || '—'}
                    </p>
                  </div>
                ) : (
                  <>
                    <input
                      type="number"
                      placeholder="e.g., 214"
                      value={formData.pharmetika_pharmacy_id}
                      onChange={handleChange('pharmetika_pharmacy_id')}
                      onBlur={handleBlur('pharmetika_pharmacy_id')}
                      disabled={isPending}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.pharmetika_pharmacy_id && errors.pharmetika_pharmacy_id ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.pharmetika_pharmacy_id && errors.pharmetika_pharmacy_id && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.pharmetika_pharmacy_id}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* NCPDP ID */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  NCPDP ID
                  {!isViewMode && <span className="text-destructive">*</span>}
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground font-mono">
                      {locationData?.ncpdp_id || '—'}
                    </p>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="e.g., 1234567"
                      value={formData.ncpdp_id}
                      onChange={handleChange('ncpdp_id')}
                      onBlur={handleBlur('ncpdp_id')}
                      disabled={isPending}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.ncpdp_id && errors.ncpdp_id ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.ncpdp_id && errors.ncpdp_id && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.ncpdp_id}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Brand Identifier */}
              <div className="space-y-2 sm:col-span-3">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Fingerprint className="h-4 w-4 text-muted-foreground" />
                  Brand Identifier (UUID)
                  {!isViewMode && <span className="text-destructive">*</span>}
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground font-mono break-all">
                      {locationData?.brand_identifier || '—'}
                    </p>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="e.g., 1c70e109-1b86-47a6-a357-c6710091428f"
                      value={formData.brand_identifier}
                      onChange={handleChange('brand_identifier')}
                      onBlur={handleBlur('brand_identifier')}
                      disabled={isPending}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.brand_identifier && errors.brand_identifier ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.brand_identifier && errors.brand_identifier && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.brand_identifier}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Payrix Payment Settings Section */}
          <div className="pt-6 border-t border-border/50 space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <CreditCard className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Payrix Payment Settings</h3>
                <p className="text-sm text-muted-foreground">Configure payment processing for this location</p>
              </div>
            </div>

            {/* Payrix Enabled Toggle */}
            <div className="flex items-center justify-between p-4 bg-muted/30 rounded-xl">
              <div className="flex items-center gap-3">
                {formData.payrix_enabled ? (
                  <ToggleRight className="h-5 w-5 text-green-600" />
                ) : (
                  <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-medium text-foreground">Payrix Payments</p>
                  <p className="text-xs text-muted-foreground">
                    {formData.payrix_enabled ? 'Payment processing is enabled' : 'Payment processing is disabled'}
                  </p>
                </div>
              </div>
              {isViewMode ? (
                <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium ${
                  locationData?.payrix_enabled
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-900/30 dark:text-gray-400'
                }`}>
                  {locationData?.payrix_enabled ? 'Enabled' : 'Disabled'}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleToggle('payrix_enabled')}
                  disabled={isPending}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 ${
                    formData.payrix_enabled ? 'bg-green-600' : 'bg-gray-200 dark:bg-gray-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      formData.payrix_enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              )}
            </div>

            {/* Payrix Merchant ID & API Key - Show only if enabled or in view mode with data */}
            {(formData.payrix_enabled || (isViewMode && locationData?.payrix_enabled)) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Merchant ID */}
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                    Merchant ID
                  </label>
                  {isViewMode ? (
                    <div className="bg-muted/30 rounded-xl px-4 py-3">
                      <p className="text-sm text-foreground font-mono">
                        {locationData?.payrix_merchant_id || '—'}
                      </p>
                    </div>
                  ) : (
                    <input
                      type="text"
                      placeholder="e.g., t1_mer_xxxxx"
                      value={formData.payrix_merchant_id}
                      onChange={handleChange('payrix_merchant_id')}
                      disabled={isPending}
                      className="w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  )}
                </div>

                {/* API Key */}
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Key className="h-4 w-4 text-muted-foreground" />
                    API Key
                    {isEditMode && <span className="text-xs text-muted-foreground font-normal">(Cannot be changed)</span>}
                  </label>
                  {isViewMode ? (
                    <div className="bg-muted/30 rounded-xl px-4 py-3">
                      <p className="text-sm text-foreground font-mono">
                        {locationData?.payrix_api_key
                          ? '••••••••' + locationData.payrix_api_key.slice(-4)
                          : '—'}
                      </p>
                    </div>
                  ) : (
                    <input
                      type="password"
                      placeholder={isEditMode ? '••••••••' : 'Enter API key'}
                      value={isEditMode ? '' : formData.payrix_api_key}
                      onChange={handleChange('payrix_api_key')}
                      disabled={isPending || isEditMode}
                      className={`w-full rounded-xl border border-border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        isEditMode ? 'bg-muted/50' : ''
                      }`}
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* View Mode: Timestamps */}
          {isViewMode && locationData && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border/50">
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Created At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(locationData.createdAt)}
                </p>
              </div>
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  <Calendar className="h-3 w-3" />
                  Updated At
                </label>
                <p className="text-sm text-foreground bg-muted/30 rounded-lg px-3 py-2">
                  {formatDate(locationData.updatedAt)}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/locations')}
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
                : (isEditMode ? 'Save Changes' : 'Create Location')
              }
            </button>
          )}
          {isViewMode && !isViewOnlyRole && (
            <button
              type="button"
              onClick={() => navigate(`/locations/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              Edit Location
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
