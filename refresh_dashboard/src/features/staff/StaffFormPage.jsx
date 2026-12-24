import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Users, User, Mail, Lock, Eye, EyeOff, MapPin, ShieldCheck, ShieldX } from 'lucide-react';
import { useStaff, useCreateStaff, useBlockStaff, useUnblockStaff } from './hooks';
import { useLocations } from '@/features/locations/hooks';
import { useAuth } from '@/shared/context';
import { BlockUnblockModal } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Validation rules
const validateForm = (values) => {
  const errors = {};

  if (!values.firstname.trim()) {
    errors.firstname = 'First name is required';
  }

  if (!values.lastname.trim()) {
    errors.lastname = 'Last name is required';
  }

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

  if (!values.location_id) {
    errors.location_id = 'Location is required';
  }

  return errors;
};

export default function StaffFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isProviderRole = user?.user_type === 'PROVIDER';
  const isStaffRole = user?.user_type === 'STAFF';
  const isViewOnlyRole = isProviderRole || isStaffRole;

  // Redirect providers/staff away from add page
  if (isViewOnlyRole && !id) {
    navigate('/staff');
    return null;
  }

  const isViewMode = !!id;
  const isAddMode = !id;

  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    email: '',
    password: '',
    location_id: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  const [showBlockModal, setShowBlockModal] = useState(false);

  // Fetch locations for dropdown
  const { data: locationsResponse } = useLocations();
  const locations = locationsResponse?.data || [];

  // Fetch staff to get the current staff data
  const { data: response, isLoading: isFetching, error: fetchError, refetch } = useStaff();
  const staffData = id ? response?.data?.find(s => s.id === parseInt(id)) : null;

  const { mutate: createStaff, isPending: isCreating, error: createError } = useCreateStaff();
  const { mutate: blockUser, isPending: isBlocking } = useBlockStaff();
  const { mutate: unblockUser, isPending: isUnblocking } = useUnblockStaff();

  const handleBlockToggle = () => {
    if (!staffData) return;

    const action = staffData.is_blocked ? unblockUser : blockUser;
    action(staffData.id, {
      onSuccess: (response) => {
        if (response.code === 200) {
          setShowBlockModal(false);
          refetch();
        }
      },
    });
  };

  useEffect(() => {
    if (staffData && isViewMode) {
      setFormData({
        firstname: staffData.firstname || '',
        lastname: staffData.lastname || '',
        email: staffData.email || '',
        password: '',
        location_id: staffData.location_id || '',
      });
    }
  }, [staffData, isViewMode]);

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
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    setTouched({
      firstname: true,
      lastname: true,
      email: true,
      password: true,
      location_id: true,
    });

    if (Object.keys(formErrors).length === 0) {
      const payload = {
        firstname: formData.firstname.trim(),
        lastname: formData.lastname.trim(),
        email: formData.email.trim(),
        password: formData.password,
        location_id: Number(formData.location_id),
      };

      createStaff(payload, {
        onSuccess: (response) => {
          if (response.code === 200) navigate('/staff');
        },
      });
    }
  };

  const getFullName = () => {
    if (!staffData) return '';
    return `${staffData.firstname || ''} ${staffData.lastname || ''}`.trim();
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

  if (id && !staffData && !isFetching) {
    return <ErrorMessage message="Coordinator not found" />;
  }

  return (
    <div className="max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/staff')}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back to Patient Coordinators</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">
          {isViewMode ? 'Coordinator Details' : 'Add New Coordinator'}
        </h1>
        <p className="text-muted-foreground mt-1">
          {isViewMode ? 'View coordinator information' : 'Create a new coordinator account'}
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header with Icon */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 flex items-center gap-4 border-b border-border/50">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden">
            {isViewMode && staffData?.image_url ? (
              <img src={staffData.image_url} alt={getFullName()} className="h-full w-full object-cover" />
            ) : (
              <Users className="h-8 w-8 text-primary" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isViewMode ? getFullName() : 'Coordinator Information'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isViewMode ? `ID: ${staffData?.id}` : 'Enter the coordinator details'}
            </p>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* API Error */}
          {createError && (
            <div className="p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-3">
              <div className="h-5 w-5 rounded-full bg-destructive/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-destructive text-xs font-bold">!</span>
              </div>
              <p className="text-sm text-destructive">
                {createError.response?.data?.message || 'An error occurred. Please try again.'}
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
                  <p className="text-sm text-foreground">{staffData?.firstname || '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Enter first name"
                    value={formData.firstname}
                    onChange={handleChange('firstname')}
                    onBlur={handleBlur('firstname')}
                    disabled={isCreating}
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
                  <p className="text-sm text-foreground">{staffData?.lastname || '—'}</p>
                </div>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Enter last name"
                    value={formData.lastname}
                    onChange={handleChange('lastname')}
                    onBlur={handleBlur('lastname')}
                    disabled={isCreating}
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

          {/* Email Field */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Mail className="h-4 w-4 text-muted-foreground" />
              Email
            </label>
            {isViewMode ? (
              <div className="bg-muted/30 rounded-xl px-4 py-3">
                <p className="text-sm text-foreground">{staffData?.email || '—'}</p>
              </div>
            ) : (
              <>
                <input
                  type="email"
                  placeholder="Enter email address"
                  value={formData.email}
                  onChange={handleChange('email')}
                  onBlur={handleBlur('email')}
                  disabled={isCreating}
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
                  {staffData?.location?.name || locations.find(l => l.id === staffData?.location_id)?.name || '—'}
                </p>
              </div>
            ) : (
              <>
                <select
                  value={formData.location_id}
                  onChange={handleChange('location_id')}
                  onBlur={handleBlur('location_id')}
                  disabled={isCreating}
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
                  disabled={isCreating}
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

          {/* View Mode: Status with Toggle */}
          {isViewMode && staffData && (
            <div className="pt-4 border-t border-border/50">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Status</label>
                {isViewOnlyRole ? (
                  <div className="bg-muted/30 rounded-xl px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                      staffData.is_blocked
                        ? 'bg-red-100 text-red-700'
                        : 'bg-green-100 text-green-700'
                    }`}>
                      {staffData.is_blocked ? (
                        <ShieldX className="h-3 w-3" />
                      ) : (
                        <ShieldCheck className="h-3 w-3" />
                      )}
                      {staffData.is_blocked ? 'Blocked' : 'Active'}
                    </span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowBlockModal(true)}
                      disabled={isBlocking || isUnblocking}
                      className={`flex items-center gap-3 w-full rounded-xl border bg-background h-12 px-4 text-sm transition-all hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50 ${
                        staffData.is_blocked ? 'border-red-300 bg-red-50/50' : 'border-green-300 bg-green-50/50'
                      }`}
                    >
                      <div className={`relative w-11 h-6 rounded-full transition-colors ${
                        staffData.is_blocked ? 'bg-red-500' : 'bg-green-500'
                      }`}>
                        <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                          staffData.is_blocked ? 'translate-x-1' : 'translate-x-6'
                        }`} />
                      </div>
                      <span className={`font-medium ${staffData.is_blocked ? 'text-red-700' : 'text-green-700'}`}>
                        {staffData.is_blocked ? 'Blocked' : 'Active'}
                      </span>
                      {staffData.is_blocked ? (
                        <ShieldX className="h-4 w-4 text-red-500 ml-auto" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-green-500 ml-auto" />
                      )}
                    </button>
                    <p className="text-xs text-muted-foreground">
                      Click to {staffData.is_blocked ? 'unblock' : 'block'} this coordinator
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
            onClick={() => navigate('/staff')}
            disabled={isCreating}
            className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            {isViewMode ? 'Back to List' : 'Cancel'}
          </button>
          {isAddMode && (
            <button
              type="submit"
              onClick={handleSubmit}
              disabled={isCreating}
              className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
            >
              {isCreating ? 'Creating...' : 'Create Coordinator'}
            </button>
          )}
        </div>
      </div>

      {/* Block/Unblock Modal */}
      <BlockUnblockModal
        isOpen={showBlockModal}
        onClose={() => setShowBlockModal(false)}
        onConfirm={handleBlockToggle}
        itemName={staffData ? `${staffData.firstname || ''} ${staffData.lastname || ''}`.trim() : ''}
        isBlocked={staffData?.is_blocked}
        isLoading={isBlocking || isUnblocking}
      />
    </div>
  );
}
