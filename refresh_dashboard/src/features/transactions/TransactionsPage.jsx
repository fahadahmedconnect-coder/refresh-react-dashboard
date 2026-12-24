import { useState, useEffect } from 'react';
import { ArrowLeft, ArrowLeftRight, User, Hash, FileText, Search, X, Check, Award, DollarSign } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useCreateTransaction } from './hooks';
import { usePatients, usePatient, patientsKeys } from '@/features/patients/hooks';
import { useAppSettings } from '@/features/settings/hooks';
import { useDebounce } from '@/shared/hooks';
import { useAuth } from '@/shared/context';
import { LoadingSpinner } from '@/shared/components/feedback';

const REFERENCE_TYPES = [
  { value: 40, label: 'Reward Earned' },
  { value: 50, label: 'Reward Redeem' },
];

// Predefined dollar values (min $50)
const DOLLAR_OPTIONS = [
  { value: 50, label: '$50' },
  { value: 100, label: '$100' },
  { value: 150, label: '$150' },
  { value: 200, label: '$200' },
  { value: 250, label: '$250' },
  { value: 300, label: '$300' },
  { value: 400, label: '$400' },
  { value: 500, label: '$500' },
  { value: 750, label: '$750' },
  { value: 1000, label: '$1000' },
];


// Validation rules
const validateForm = (values, availablePoints = 0) => {
  const errors = {};

  if (!values.user_id) {
    errors.user_id = 'Please select a patient';
  }

  if (!values.reference_type) {
    errors.reference_type = 'Reference type is required';
  }

  if (!values.transaction_points || values.transaction_points <= 0) {
    errors.transaction_points = 'Amount must be greater than 0';
  }

  if (!values.description.trim()) {
    errors.description = 'Description is required';
  } else if (values.description.trim().length < 3) {
    errors.description = 'Description must be at least 3 characters';
  }

  return errors;
};

export default function TransactionsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isProvider = user?.user_type === 'PROVIDER';
  const isStaff = user?.user_type === 'STAFF';
  const isDeductOnly = isProvider || isStaff;
  const [searchParams] = useSearchParams();
  const patientIdFromUrl = searchParams.get('patient_id');
  const pointsFromUrl = searchParams.get('points');

  // Staff and providers can only do deductions (Reward Redeem)
  const availableReferenceTypes = isDeductOnly
    ? REFERENCE_TYPES.filter((type) => type.value === 50)
    : REFERENCE_TYPES;

  const [searchQuery, setSearchQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [availablePoints, setAvailablePoints] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);

  const [formData, setFormData] = useState({
    user_id: '',
    reference_type: '',
    transaction_type: '',
    transaction_points: '',
    description: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // Fetch patient if patient_id is in URL
  const { data: patientResponse, isLoading: isLoadingPatient } = usePatient(patientIdFromUrl);

  // Pre-fill patient data from URL params
  useEffect(() => {
    if (patientIdFromUrl && patientResponse?.data) {
      const patient = patientResponse.data;
      setSelectedPatient(patient);
      setAvailablePoints(patient.total_points || Number(pointsFromUrl) || 0);
      setFormData((prev) => ({
        ...prev,
        user_id: patient.id,
        reference_type: '50', // Reward Redeem
        transaction_type: 'debit',
      }));
    }
  }, [patientIdFromUrl, patientResponse, pointsFromUrl]);

  // Fetch patients for dropdown
  const { data: patientsResponse, isLoading: isLoadingPatients } = usePatients({
    ...(debouncedSearch && { search: debouncedSearch }),
  });
  const patients = patientsResponse?.data || [];

  // Fetch app settings for conversion rate
  const { data: appSettingsResponse } = useAppSettings();
  const conversionRate = appSettingsResponse?.data?.conversion_rate || 0;

  const { mutate: createTransaction, isPending, error: apiError } = useCreateTransaction();

  const handleChange = (field) => (e) => {
    const value = e.target.type === 'number' ? Number(e.target.value) : e.target.value;

    // Auto-set transaction type based on reference type
    if (field === 'reference_type') {
      const referenceValue = Number(value);
      // Reward Earned (40) → Credit, Reward Redeem (50) → Debit
      const autoTransactionType = referenceValue === 40 ? 'credit' : 'debit';

      setFormData((prev) => ({
        ...prev,
        [field]: value,
        transaction_type: autoTransactionType,
        transaction_points: '', // Clear amount when switching types
      }));

      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: '' }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: '' }));
      }
    }
    setSuccessMessage('');
  };

  const handleBlur = (field) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldErrors = validateForm(formData, availablePoints);
    if (fieldErrors[field]) {
      setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] }));
    }
  };

  const handlePatientSelect = (patient) => {
    setSelectedPatient(patient);
    setAvailablePoints(patient.total_points || 0);
    setFormData((prev) => ({ ...prev, user_id: patient.id }));
    setSearchQuery('');
    setIsDropdownOpen(false);
    if (errors.user_id) {
      setErrors((prev) => ({ ...prev, user_id: '' }));
    }
  };

  const clearPatient = () => {
    setSelectedPatient(null);
    setAvailablePoints(0);
    setFormData((prev) => ({ ...prev, user_id: '' }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formErrors = validateForm(formData, availablePoints);
    setErrors(formErrors);
    setTouched({
      user_id: true,
      reference_type: true,
      transaction_points: true,
      description: true,
    });

    if (Object.keys(formErrors).length === 0) {
      // Convert dollar amount to points (dollars / conversionRate = points)
      const dollarAmount = Number(formData.transaction_points);
      const pointsToSend = conversionRate > 0 ? Math.round(dollarAmount / conversionRate) : dollarAmount;

      const payload = {
        user_id: formData.user_id,
        reference_type: Number(formData.reference_type),
        transaction_type: formData.transaction_type,
        transaction_points: pointsToSend,
        description: formData.description.trim(),
      };

      createTransaction(payload, {
        onSuccess: (response) => {
          if (response.code === 200) {
            const isRedemption = payload.reference_type === 50;
            const isEarning = payload.reference_type === 40;

            let message = 'Transaction created successfully!';
            if (conversionRate > 0) {
              if (isRedemption) {
                message = `Successfully redeemed $${dollarAmount} (${pointsToSend.toLocaleString()} points)!`;
              } else if (isEarning) {
                message = `Successfully awarded $${dollarAmount} (${pointsToSend.toLocaleString()} points)!`;
              }
            }
            setSuccessMessage(message);

            // Invalidate patients queries to refetch updated points
            queryClient.invalidateQueries({ queryKey: ['patients'] });

            // If redirected from patient page, keep patient selected but update points
            if (patientIdFromUrl) {
              // Invalidate specific patient query to refetch updated data
              queryClient.invalidateQueries({ queryKey: patientsKeys.detail(patientIdFromUrl) });

              // Calculate new points after transaction
              const newPoints = isRedemption
                ? Math.max(0, availablePoints - pointsToSend)
                : availablePoints + pointsToSend;

              setAvailablePoints(newPoints);
              setSelectedPatient((prev) => prev ? { ...prev, total_points: newPoints } : null);

              // Reset only transaction fields, keep patient selected
              setFormData((prev) => ({
                ...prev,
                transaction_points: '',
                description: '',
              }));
            } else {
              // Full reset when not from URL
              setFormData({
                user_id: '',
                reference_type: '',
                transaction_type: '',
                transaction_points: '',
                description: '',
              });
              setSelectedPatient(null);
              setAvailablePoints(0);
            }
            setTouched({});
          }
        },
      });
    }
  };

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="text-sm">Back</span>
        </button>
        <h1 className="text-2xl font-bold text-foreground">Create Transaction</h1>
        <p className="text-muted-foreground mt-1">
          Add or deduct points from a patient's account
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
        {/* Card Header with Icon */}
        <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-8 flex items-center gap-4 border-b border-border/50">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-sm flex items-center justify-center">
            <ArrowLeftRight className="h-8 w-8 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Transaction Details</h2>
            <p className="text-sm text-muted-foreground">Enter the transaction information</p>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Success Message */}
          {successMessage && (
            <div className="p-4 rounded-xl bg-success/10 border border-success/20 flex items-start gap-3">
              <div className="h-5 w-5 rounded-full bg-success/20 flex items-center justify-center shrink-0 mt-0.5">
                <Check className="h-3 w-3 text-success" />
              </div>
              <p className="text-sm text-success">{successMessage}</p>
            </div>
          )}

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

          {/* Patient Selection */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <User className="h-4 w-4 text-muted-foreground" />
              Patient
            </label>
            {isLoadingPatient ? (
              <div className="flex items-center justify-center p-4 rounded-xl border border-border bg-muted/30">
                <LoadingSpinner size="sm" />
              </div>
            ) : selectedPatient ? (
              <div className="flex items-center gap-3 p-3 rounded-xl border border-border bg-muted/30">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium">
                  {selectedPatient.firstname?.charAt(0) || 'P'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {selectedPatient.firstname} {selectedPatient.lastname}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{selectedPatient.email}</p>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">
                  <Award className="h-3.5 w-3.5" />
                  <span className="text-xs font-semibold">{availablePoints.toLocaleString()} pts</span>
                </div>
                {!patientIdFromUrl && (
                  <button
                    type="button"
                    onClick={clearPatient}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search patients by name or email..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  onFocus={() => setIsDropdownOpen(true)}
                  className={`w-full rounded-xl border bg-background h-12 pl-11 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                    touched.user_id && errors.user_id ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
                {/* Dropdown */}
                {isDropdownOpen && (
                  <div className="absolute z-10 w-full mt-2 bg-card border border-border rounded-xl shadow-lg max-h-60 overflow-y-auto">
                    {isLoadingPatients ? (
                      <div className="p-4 flex items-center justify-center">
                        <LoadingSpinner size="sm" />
                      </div>
                    ) : patients.length === 0 ? (
                      <div className="p-4 text-center text-sm text-muted-foreground">
                        {searchQuery ? 'No patients found' : 'Type to search patients'}
                      </div>
                    ) : (
                      patients.map((patient) => (
                        <button
                          key={patient.id}
                          type="button"
                          onClick={() => handlePatientSelect(patient)}
                          className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-left"
                        >
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-medium">
                            {patient.firstname?.charAt(0) || 'P'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">
                              {patient.firstname} {patient.lastname}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">{patient.email}</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
            {touched.user_id && errors.user_id && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                {errors.user_id}
              </p>
            )}
          </div>

          {/* Reference Type */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Hash className="h-4 w-4 text-muted-foreground" />
              Reference Type
            </label>
            <select
              value={formData.reference_type}
              onChange={handleChange('reference_type')}
              onBlur={handleBlur('reference_type')}
              disabled={isPending}
              className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                touched.reference_type && errors.reference_type ? 'border-destructive focus:ring-destructive/20' : 'border-border'
              }`}
            >
              <option value="">Select type</option>
              {availableReferenceTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
            {touched.reference_type && errors.reference_type && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                {errors.reference_type}
              </p>
            )}
          </div>

          {/* Amount */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              Amount
            </label>
            {formData.transaction_type === 'credit' ? (
              /* Free text input for Reward Earned */
              <div className="relative">
                <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Enter amount"
                  value={formData.transaction_points}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, transaction_points: e.target.value }));
                    if (errors.transaction_points) {
                      setErrors((prev) => ({ ...prev, transaction_points: '' }));
                    }
                    setSuccessMessage('');
                  }}
                  onBlur={handleBlur('transaction_points')}
                  disabled={isPending}
                  className={`w-full rounded-xl border bg-background h-12 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                    touched.transaction_points && errors.transaction_points ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                  }`}
                />
              </div>
            ) : (
              /* Dropdown for Reward Redeem */
              (() => {
                // Check if there are any valid options for redemption
                const hasValidOptions = formData.transaction_type !== 'debit' ||
                  (conversionRate > 0 && DOLLAR_OPTIONS.some(opt => (opt.value / conversionRate) <= availablePoints));

                const notEnoughPoints = formData.transaction_type === 'debit' && selectedPatient && !hasValidOptions;

                return (
                  <select
                    value={formData.transaction_points}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, transaction_points: e.target.value }));
                      if (errors.transaction_points) {
                        setErrors((prev) => ({ ...prev, transaction_points: '' }));
                      }
                      setSuccessMessage('');
                    }}
                    onBlur={handleBlur('transaction_points')}
                    disabled={isPending || notEnoughPoints}
                    className={`w-full rounded-xl border bg-background h-12 px-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                      touched.transaction_points && errors.transaction_points ? 'border-destructive focus:ring-destructive/20' : 'border-border'
                    }`}
                  >
                    {notEnoughPoints ? (
                      <option value="">Not enough points to redeem</option>
                    ) : (
                      <>
                        <option value="">Select amount</option>
                        {DOLLAR_OPTIONS
                          .filter(opt => {
                            if (formData.transaction_type === 'debit' && conversionRate > 0) {
                              const requiredPoints = opt.value / conversionRate;
                              return requiredPoints <= availablePoints;
                            }
                            return true;
                          })
                          .map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                      </>
                    )}
                  </select>
                );
              })()
            )}
            {formData.transaction_type === 'debit' && selectedPatient && conversionRate > 0 && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <DollarSign className="h-3 w-3 text-green-500" />
                Available balance: <span className="font-semibold text-foreground">${(availablePoints * conversionRate).toFixed(2)}</span> ({availablePoints.toLocaleString()} points)
              </p>
            )}
            {touched.transaction_points && errors.transaction_points && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                {errors.transaction_points}
              </p>
            )}
          </div>

          {/* Points Conversion Info - Show for both Earn and Redeem */}
          {formData.reference_type && conversionRate > 0 && formData.transaction_points > 0 && (
            <div className={`p-4 rounded-xl border ${
              formData.transaction_type === 'credit'
                ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <Award className={`h-5 w-5 ${
                  formData.transaction_type === 'credit'
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-green-600 dark:text-green-400'
                }`} />
                <span className={`text-sm font-medium ${
                  formData.transaction_type === 'credit'
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-green-700 dark:text-green-300'
                }`}>
                  Points Conversion
                </span>
              </div>

              {/* Calculated Points Value */}
              <div className="flex items-center justify-between">
                <span className={`text-sm ${
                  formData.transaction_type === 'credit'
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-green-700 dark:text-green-300'
                }`}>
                  {formData.transaction_type === 'credit' ? 'Awarding' : 'Redeeming'}{' '}
                  <span className="font-semibold">${Number(formData.transaction_points).toLocaleString()}</span>
                </span>
                <span className={`text-lg font-bold ${
                  formData.transaction_type === 'credit'
                    ? 'text-blue-700 dark:text-blue-300'
                    : 'text-green-700 dark:text-green-300'
                }`}>
                  {Math.round(Number(formData.transaction_points) / conversionRate).toLocaleString()} points
                </span>
              </div>
              <p className={`text-xs mt-2 ${
                formData.transaction_type === 'credit'
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-green-600 dark:text-green-400'
              }`}>
                {formData.transaction_type === 'credit'
                  ? 'Points equivalent being added to patient account'
                  : 'Points will be deducted from patient account'}
              </p>
            </div>
          )}

          {/* Description */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Description
            </label>
            <textarea
              placeholder="Enter transaction description"
              value={formData.description}
              onChange={handleChange('description')}
              onBlur={handleBlur('description')}
              disabled={isPending}
              rows={3}
              className={`w-full rounded-xl border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none ${
                touched.description && errors.description ? 'border-destructive focus:ring-destructive/20' : 'border-border'
              }`}
            />
            {touched.description && errors.description && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <span className="inline-block h-1 w-1 rounded-full bg-destructive"></span>
                {errors.description}
              </p>
            )}
          </div>
        </form>

        {/* Card Footer - Actions */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm"
          >
            {isPending ? 'Creating...' : 'Create Transaction'}
          </button>
        </div>
      </div>
    </div>
  );
}
