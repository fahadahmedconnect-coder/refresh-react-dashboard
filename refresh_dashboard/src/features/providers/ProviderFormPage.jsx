import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Stethoscope, User, Mail, Lock, Eye, EyeOff, FileText, Hash, ShieldCheck, ShieldX, MapPin, BadgeCheck, Pencil, Phone, Award } from 'lucide-react';
import { useProviders, useCreateProvider, useUpdateProvider, useBlockUser, useUnblockUser } from './hooks';
import { useLocations } from '@/features/locations/hooks';
import { useAuth } from '@/shared/context';
import { BlockUnblockModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Credential options
const CREDENTIAL_OPTIONS = [
  { value: 'MD', label: 'MD - Doctor of Medicine' },
  { value: 'DO', label: 'DO - Doctor of Osteopathic Medicine' },
  { value: 'NP', label: 'NP - Nurse Practitioner' },
  { value: 'PA', label: 'PA - Physician Assistant' },
];

// Validation rules
const validateForm = (values, { isEditMode = false } = {}) => {
  const errors = {};

  if (!values.firstname.trim()) {
    errors.firstname = 'First name is required';
  }

  if (!values.lastname.trim()) {
    errors.lastname = 'Last name is required';
  }

  if (!isEditMode) {
    if (!values.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      errors.email = 'Please enter a valid email';
    }

    if (!values.password.trim()) {
      errors.password = 'Password is required';
    } else if (values.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }
  }

  if (!values.mobile_no.trim()) {
    errors.mobile_no = 'Mobile number is required';
  }

  if (!values.credential) {
    errors.credential = 'Credential is required';
  }

  if (!values.license_number.trim()) {
    errors.license_number = 'License number is required';
  }

  if (!values.npi_number.trim()) {
    errors.npi_number = 'NPI number is required';
  }

  if (!values.dea_number.trim()) {
    errors.dea_number = 'DEA number is required';
  }

  if (!values.location_id) {
    errors.location_id = 'Location is required';
  }

  return errors;
};

export default function ProviderFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const isProviderRole = user?.user_type === 'PROVIDER';
  const isStaffRole = user?.user_type === 'STAFF';
  const isViewOnlyRole = isProviderRole || isStaffRole;

  // Force view mode for providers and staff, redirect if trying to add
  const requestedMode = searchParams.get('mode') || (id ? 'view' : 'add');
  const mode = isViewOnlyRole ? 'view' : requestedMode;

  // Redirect providers/staff away from add page
  if (isViewOnlyRole && !id) {
    navigate('/providers');
    return null;
  }

  const isAddMode = mode === 'add';
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';

  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    email: '',
    password: '',
    mobile_no: '',
    credential: '',
    license_number: '',
    npi_number: '',
    dea_number: '',
    location_id: '',
    is_licensed: true,
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const [showBlockModal, setShowBlockModal] = useState(false);

  // Fetch locations for dropdown
  const { data: locationsResponse } = useLocations();
  const locations = locationsResponse?.data || [];

  // Fetch providers to get the current provider data
  const { data: response, isLoading: isFetching, error: fetchError, refetch } = useProviders();
  const providerData = id ? response?.data?.find(p => p.id === parseInt(id)) : null;

  const { mutate: createProvider, isPending: isCreating, error: createError } = useCreateProvider();
  const { mutate: updateProvider, isPending: isUpdating, error: updateError } = useUpdateProvider();
  const { mutate: blockUser, isPending: isBlocking } = useBlockUser();
  const { mutate: unblockUser, isPending: isUnblocking } = useUnblockUser();

  const isSaving = isCreating || isUpdating;
  const saveError = createError || updateError;

  const handleBlockToggle = () => {
    if (!providerData) return;

    const action = providerData.is_blocked ? unblockUser : blockUser;
    action(providerData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setShowBlockModal(false);
          refetch();
        }
      },
    });
  };

  useEffect(() => {
    if (providerData && (isViewMode || isEditMode)) {
      setFormData({
        firstname: providerData.firstname || '',
        lastname: providerData.lastname || '',
        email: providerData.email || '',
        password: '',
        mobile_no: providerData.mobile_no || '',
        credential: providerData.credential || '',
        license_number: providerData.license_number || '',
        npi_number: providerData.npi_number || '',
        dea_number: providerData.dea_number || '',
        location_id: providerData.location_id || '',
        is_licensed: providerData.is_licensed ?? true,
      });
    }
  }, [providerData, isViewMode, isEditMode]);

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
    const formErrors = validateForm(formData, { isEditMode });
    setErrors(formErrors);
    setTouched({
      firstname: true,
      lastname: true,
      email: true,
      password: true,
      mobile_no: true,
      credential: true,
      license_number: true,
      npi_number: true,
      dea_number: true,
      location_id: true,
    });

    if (Object.keys(formErrors).length === 0) {
      if (isEditMode) {
        // Update existing provider (PATCH)
        const payload = {
          id: parseInt(id),
          firstname: formData.firstname.trim(),
          lastname: formData.lastname.trim(),
          mobile_no: formData.mobile_no.trim(),
          credential: formData.credential,
          license_number: formData.license_number.trim(),
          npi_number: formData.npi_number.trim(),
          dea_number: formData.dea_number.trim(),
          is_licensed: formData.is_licensed ? 1 : 0,
          location_id: Number(formData.location_id),
        };

        updateProvider(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/providers');
          },
        });
      } else {
        // Create new provider (POST)
        const payload = {
          firstname: formData.firstname.trim(),
          lastname: formData.lastname.trim(),
          email: formData.email.trim(),
          password: formData.password,
          mobile_no: formData.mobile_no.trim(),
          credential: formData.credential,
          license_number: formData.license_number.trim(),
          npi_number: formData.npi_number.trim(),
          dea_number: formData.dea_number.trim(),
          is_licensed: formData.is_licensed,
          location_id: Number(formData.location_id),
        };

        createProvider(payload, {
          onSuccess: (response) => {
            if (response.code === 200) navigate('/providers');
          },
        });
      }
    }
  };

  const getFullName = () => {
    if (!providerData) return '';
    return `${providerData.firstname || ''} ${providerData.lastname || ''}`.trim();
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

  if (id && !providerData && !isFetching) {
    return <ErrorMessage message="Provider not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/providers')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Providers</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">
          {isViewMode ? 'Provider Details' : isEditMode ? 'Edit Provider' : 'Add New Provider'}
        </h1>
        <p className="text-muted-foreground mt-1">
          {isViewMode ? 'View provider information' : isEditMode ? 'Update provider information' : 'Create a new healthcare provider account'}
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header with Icon */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 flex items-center gap-4 border-b border-border/50">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
            {isViewMode && providerData?.image_url ? (
              <img src={providerData.image_url} alt={getFullName()} className="h-full w-full object-cover" />
            ) : (
              <Stethoscope className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode || isEditMode ? getFullName() : 'Provider Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${providerData?.id}` : isEditMode ? `Editing ID: ${providerData?.id}` : 'Enter the provider details'}
            </p>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* API Error */}
          {saveError && (
            <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
              <div className="h-5 w-5 rounded-full bg-destructive/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-destructive text-xs font-bold">!</span>
              </div>
              <p className="text-sm text-destructive">
                {saveError.response?.data?.message || 'An error occurred. Please try again.'}
              </p>
            </div>
          )}

          {/* Name Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* First Name */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <User className="h-4 w-4 text-muted-foreground" />
                First Name
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{providerData?.firstname || '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Enter first name"
                    value={formData.firstname}
                    onChange={handleChange('firstname')}
                    onBlur={handleBlur('firstname')}
                    disabled={isSaving}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.firstname && errors.firstname ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.firstname && errors.firstname && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.firstname}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Last Name */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <User className="h-4 w-4 text-muted-foreground" />
                Last Name
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{providerData?.lastname || '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Enter last name"
                    value={formData.lastname}
                    onChange={handleChange('lastname')}
                    onBlur={handleBlur('lastname')}
                    disabled={isSaving}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.lastname && errors.lastname ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.lastname && errors.lastname && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.lastname}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Email Field - Read-only in edit mode */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Mail className="h-4 w-4 text-muted-foreground" />
              Email
            </label>
            {isViewMode || isEditMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{providerData?.email || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={handleChange('email')}
                  onBlur={handleBlur('email')}
                  disabled={isSaving}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.email && errors.email ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {touched.email && errors.email && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.email}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Location Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              Location
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">
                  {providerData?.location?.name || locations.find(l => l.id === providerData?.location_id)?.name || '—'}
                </p>
              </div>
            ) : (
              <>
                <select
                  value={formData.location_id}
                  onChange={handleChange('location_id')}
                  onBlur={handleBlur('location_id')}
                  disabled={isSaving}
                  className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.location_id && errors.location_id ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                >
                  <option value="">Select location</option>
                  {locations.map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </select>
                {touched.location_id && errors.location_id && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                    {errors.location_id}
                  </p>
                )}
              </>
            )}
          </div>

          {/* Mobile Number & Credential */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Mobile Number */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Phone className="h-4 w-4 text-muted-foreground" />
                Mobile Number
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{providerData?.mobile_no || '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="tel"
                    placeholder="+15551234567"
                    value={formData.mobile_no}
                    onChange={handleChange('mobile_no')}
                    onBlur={handleBlur('mobile_no')}
                    disabled={isSaving}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.mobile_no && errors.mobile_no ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  />
                  {touched.mobile_no && errors.mobile_no && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.mobile_no}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Credential */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Award className="h-4 w-4 text-muted-foreground" />
                Credential
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <p className="text-sm text-foreground">{providerData?.credential || '—'}</p>
                </div>
              ) : (
                <>
                  <select
                    value={formData.credential}
                    onChange={handleChange('credential')}
                    onBlur={handleBlur('credential')}
                    disabled={isSaving}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.credential && errors.credential ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  >
                    <option value="">Select credential</option>
                    {CREDENTIAL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {touched.credential && errors.credential && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                      {errors.credential}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Password Field - Only in Add Mode */}
          {isAddMode && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Lock className="h-4 w-4 text-muted-foreground" />
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  value={formData.password}
                  onChange={handleChange('password')}
                  onBlur={handleBlur('password')}
                  disabled={isSaving}
                  className={`w-full rounded-xl border bg-background h-12 px-4 pr-12 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.password && errors.password ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {touched.password && errors.password && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                  {errors.password}
                </p>
              )}
            </div>
          )}

          {/* License Numbers Section */}
          <div className="pt-4 border-t border-border/50">
            <h3 className="text-sm font-medium text-foreground mb-4 flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              License Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* License Number */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  License #
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground font-mono truncate">{providerData?.license_number || '—'}</p>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="License number"
                      value={formData.license_number}
                      onChange={handleChange('license_number')}
                      onBlur={handleBlur('license_number')}
                      disabled={isSaving}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.license_number && errors.license_number ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.license_number && errors.license_number && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.license_number}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* NPI Number */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  NPI #
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground font-mono truncate">{providerData?.npi_number || '—'}</p>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="NPI number"
                      value={formData.npi_number}
                      onChange={handleChange('npi_number')}
                      onBlur={handleBlur('npi_number')}
                      disabled={isSaving}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.npi_number && errors.npi_number ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.npi_number && errors.npi_number && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.npi_number}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* DEA Number */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Hash className="h-4 w-4 text-muted-foreground" />
                  DEA #
                </label>
                {isViewMode ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <p className="text-sm text-foreground font-mono truncate">{providerData?.dea_number || '—'}</p>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      placeholder="DEA number"
                      value={formData.dea_number}
                      onChange={handleChange('dea_number')}
                      onBlur={handleBlur('dea_number')}
                      disabled={isSaving}
                      className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                        touched.dea_number && errors.dea_number ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                      }`}
                    />
                    {touched.dea_number && errors.dea_number && (
                      <p className="text-xs text-destructive flex items-center gap-1">
                        <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                        {errors.dea_number}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Is Licensed Toggle */}
            <div className="mt-4 space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <BadgeCheck className="h-4 w-4 text-muted-foreground" />
                License Status
              </label>
              {isViewMode ? (
                <div className="bg-muted/30 rounded-xl px-4 py-3">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                    providerData?.is_licensed
                      ? 'bg-green-100 text-green-700'
                      : 'bg-amber-100 text-amber-700'
                  }`}>
                    <BadgeCheck className="h-3 w-3" />
                    {providerData?.is_licensed ? 'Licensed' : 'Not Licensed'}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, is_licensed: !prev.is_licensed }))}
                  disabled={isSaving}
                  className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    formData.is_licensed ? 'border-green-300 bg-green-50/50' : 'border-amber-300 bg-amber-50/50'
                  }`}
                >
                  <div className={`relative w-11 h-6 rounded-full transition-colors ${
                    formData.is_licensed ? 'bg-green-500' : 'bg-amber-500'
                  }`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      formData.is_licensed ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                  </div>
                  <span className={`font-medium ${formData.is_licensed ? 'text-green-700' : 'text-amber-700'}`}>
                    {formData.is_licensed ? 'Licensed' : 'Not Licensed'}
                  </span>
                  <BadgeCheck className={`h-4 w-4 ml-auto ${formData.is_licensed ? 'text-green-500' : 'text-amber-500'}`} />
                </button>
              )}
            </div>
          </div>

          {/* View Mode: Status with Toggle */}
          {isViewMode && providerData && (
            <div className="pt-4 border-t border-border/50">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Status</label>
                {isViewOnlyRole ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      providerData.is_blocked
                        ? 'bg-red-100 text-red-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {providerData.is_blocked ? (
                        <ShieldX className="h-3 w-3" />
                      ) : (
                        <ShieldCheck className="h-3 w-3" />
                      )}
                      {providerData.is_blocked ? 'Blocked' : 'Active'}
                    </span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowBlockModal(true)}
                      disabled={isBlocking || isUnblocking}
                      className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50 ${
                        providerData.is_blocked ? 'border-red-300 bg-red-50/50' : 'border-green-300 bg-green-50/50'
                      }`}
                    >
                      <div className={`relative w-11 h-6 rounded-full transition-colors ${
                        providerData.is_blocked ? 'bg-red-500' : 'bg-green-500'
                      }`}>
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                          providerData.is_blocked ? 'translate-x-1' : 'translate-x-6'
                        }`} />
                      </div>
                      <span className={`font-medium ${providerData.is_blocked ? 'text-red-700' : 'text-green-700'}`}>
                        {providerData.is_blocked ? 'Blocked' : 'Active'}
                      </span>
                      {providerData.is_blocked ? (
                        <ShieldX className="h-4 w-4 text-red-500 ml-auto" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-green-500 ml-auto" />
                      )}
                    </button>
                    <p className="text-xs text-muted-foreground">
                      Click to {providerData.is_blocked ? 'unblock' : 'block'} this provider
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/providers')}
            disabled={isSaving}
            className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            {isViewMode ? 'Back to List' : 'Cancel'}
          </button>
          {isViewMode && !isViewOnlyRole && (
            <button
              type="button"
              onClick={() => navigate(`/providers/${id}?mode=edit`)}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <Pencil className="h-4 w-4" />
              Edit Provider
            </button>
          )}
          {isEditMode && (
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isSaving}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
            >
              {isUpdating ? 'Saving...' : 'Save Changes'}
            </button>
          )}
          {isAddMode && (
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isSaving}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
            >
              {isCreating ? 'Creating...' : 'Create Provider'}
            </button>
          )}
        </div>
      </div>

      {/* Block/Unblock Modal */}
      <BlockUnblockModal
        isOpen={showBlockModal}
        onClose={() => setShowBlockModal(false)}
        onConfirm={handleBlockToggle}
        itemName={providerData ? `${providerData.firstname || ''} ${providerData.lastname || ''}`.trim() : ''}
        isBlocked={providerData?.is_blocked}
        isLoading={isBlocking || isUnblocking}
      />
    </div>
  );
}
