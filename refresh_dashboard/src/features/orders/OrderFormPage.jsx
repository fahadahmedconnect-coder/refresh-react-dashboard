import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Plus, Trash2, User, Calendar, Pill, Search, X, ChevronDown, DollarSign, RefreshCw, Truck, Building2, Home, AlertCircle } from 'lucide-react';
import { useCreateOrder, useShippingMethods } from './hooks';
import { usePatients } from '@/features/patients/hooks';
import { useMedications } from '@/features/medications/hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner } from '@/shared/components/feedback';

// Medication Info Component
function MedicationInfo({ medication }) {
  if (!medication) return null;

  return (
    <div className="mt-2 flex justify-start">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
        <DollarSign className="h-4 w-4 text-green-600" />
        <span className="text-sm text-muted-foreground">Price:</span>
        <span className="text-sm font-semibold text-green-700 dark:text-green-400">
          ${medication.price?.toFixed(2) || '0.00'}
        </span>
      </div>
    </div>
  );
}

// Searchable Select Component
function SearchableSelect({ options, value, onChange, placeholder, displayKey, error, icon: Icon }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedOption = options.find(opt => opt.id === parseInt(value));

  const filteredOptions = options.filter(opt => {
    const searchLower = search.toLowerCase();
    const name = opt.name || `${opt.firstname || ''} ${opt.lastname || ''}`.trim();
    const email = opt.email || '';
    return name.toLowerCase().includes(searchLower) || email.toLowerCase().includes(searchLower);
  });

  const getDisplayName = (opt) => {
    if (!opt) return '';
    if (opt.name) return opt.name;
    if (opt.firstname || opt.lastname) {
      return `${opt.firstname || ''} ${opt.lastname || ''}`.trim();
    }
    return opt.email?.split('@')[0] || '';
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (opt) => {
    onChange(opt.id.toString());
    setIsOpen(false);
    setSearch('');
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange('');
    setSearch('');
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) setTimeout(() => inputRef.current?.focus(), 0);
        }}
        className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground cursor-pointer flex items-center gap-2 transition-all ${
          error ? 'border-destructive' : isOpen ? 'border-primary ring-2 ring-primary/20' : 'border-border'
        }`}
      >
        {Icon && <Icon className="h-4 w-4 text-muted-foreground shrink-0" />}
        <span className={`flex-1 truncate ${selectedOption ? 'text-foreground' : 'text-muted-foreground'}`}>
          {selectedOption ? `${getDisplayName(selectedOption)}${selectedOption.email ? ` (${selectedOption.email})` : ''}` : placeholder}
        </span>
        {selectedOption && (
          <button type="button" onClick={handleClear} className="p-0.5 hover:bg-muted rounded">
            <X className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-xl shadow-lg overflow-hidden">
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>
          <div className="max-h-60 overflow-y-auto">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-3 text-sm text-muted-foreground text-center">No results found</div>
            ) : (
              filteredOptions.map(opt => (
                <div
                  key={opt.id}
                  onClick={() => handleSelect(opt)}
                  className={`px-4 py-2.5 cursor-pointer hover:bg-muted transition-colors ${
                    opt.id === parseInt(value) ? 'bg-primary/10' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0 overflow-hidden">
                      {opt.image_url ? (
                        <img src={opt.image_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <User className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{getDisplayName(opt)}</p>
                      {opt.email && <p className="text-xs text-muted-foreground truncate">{opt.email}</p>}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Helper to format date as YYYY-MM-DD
const formatDateForInput = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get today's date formatted
const getTodayDate = () => formatDateForInput(new Date());

// Get date 7 days from now
const getDefaultDueDate = () => {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return formatDateForInput(date);
};

export default function OrderFormPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preSelectedPatientId = searchParams.get('patient_id') || '';

  const { mutate: createOrder, isPending: isCreating } = useCreateOrder();
  const { data: patientsResponse, isLoading: isLoadingPatients } = usePatients();
  const { data: medicationsResponse, isLoading: isLoadingMedications } = useMedications();

  const patients = patientsResponse?.data || [];
  const medications = medicationsResponse?.data || [];

  const [formData, setFormData] = useState({
    patient_id: preSelectedPatientId,
    due_date: getDefaultDueDate(),
    total_refills: 0,
    refill_interval: '',
    delivery_type: 'patient',
    shipping_method_id: '',
    notes: '',
  });

  const [items, setItems] = useState([
    { medication_id: '', quantity: 1, date_prescribed: getTodayDate(), sig: '' }
  ]);

  // Get selected medication IDs for shipping method filtering
  const selectedMedicationIds = useMemo(() => {
    return items
      .filter(item => item.medication_id)
      .map(item => parseInt(item.medication_id, 10));
  }, [items]);

  // Fetch shipping methods based on selected medications
  const { data: shippingResponse, isLoading: isLoadingShipping } = useShippingMethods(selectedMedicationIds);
  // Filter out "payment" type shipping methods
  const shippingMethods = (shippingResponse?.data || []).filter(method =>
    method.identifier?.toLowerCase() !== 'payment' &&
    !method.customer_description?.toLowerCase().includes('payment')
  );
  const requiresColdPack = shippingResponse?.requires_cold_pack || false;

  // Update patient_id when URL param changes or patients load
  useEffect(() => {
    if (preSelectedPatientId && patients.length > 0) {
      const patientExists = patients.some(p => p.id === parseInt(preSelectedPatientId));
      if (patientExists) {
        setFormData(prev => ({ ...prev, patient_id: preSelectedPatientId }));
      }
    }
  }, [preSelectedPatientId, patients]);

  const [errors, setErrors] = useState({});
  const [apiErrors, setApiErrors] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleItemChange = (index, field, value) => {
    setItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    if (errors[`items.${index}.${field}`]) {
      setErrors(prev => ({ ...prev, [`items.${index}.${field}`]: null }));
    }
  };

  const addItem = () => {
    setItems(prev => [
      ...prev,
      { medication_id: '', quantity: 1, date_prescribed: getTodayDate(), sig: '' }
    ]);
  };

  // Get selected medication details
  const getSelectedMedication = (medicationId) => {
    return medications.find(med => med.id === parseInt(medicationId));
  };

  const removeItem = (index) => {
    if (items.length === 1) return;
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.patient_id) {
      newErrors.patient_id = 'Patient is required';
    }

    if (!formData.due_date) {
      newErrors.due_date = 'Due date is required';
    }

    if (!formData.shipping_method_id) {
      newErrors.shipping_method_id = 'Shipping method is required';
    }

    // Validate refill interval if total_refills > 0
    if (parseInt(formData.total_refills) > 0 && !formData.refill_interval) {
      newErrors.refill_interval = 'Refill interval is required when refills are enabled';
    }

    items.forEach((item, index) => {
      if (!item.medication_id) {
        newErrors[`items.${index}.medication_id`] = 'Medication is required';
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validate()) return;

    const orderData = {
      patient_id: parseInt(formData.patient_id, 10),
      due_date: formData.due_date,
      shipping_method_id: parseInt(formData.shipping_method_id, 10),
      delivery_type: formData.delivery_type,
      status: 10, // PAYMENT_PENDING status
      items: items.map(item => ({
        medication_id: parseInt(item.medication_id, 10),
        quantity: parseInt(item.quantity, 10),
        date_prescribed: item.date_prescribed || undefined,
        sig: item.sig || undefined,
        // rx_number, lot_number - Added by Pharmetika
      })),
    };

    // Add refill settings if total_refills > 0
    const totalRefills = parseInt(formData.total_refills, 10);
    if (totalRefills > 0) {
      orderData.total_refills = totalRefills;
      orderData.refill_interval = formData.refill_interval;
    }

    // Add notes if provided
    if (formData.notes.trim()) {
      orderData.notes = formData.notes.trim();
    }

    // Clear previous API errors
    setApiErrors([]);

    createOrder(orderData, {
      onSuccess: (response) => {
        if (response.code === 200 || response.code === 201) {
          navigate('/orders');
        }
      },
      onError: (error) => {
        // Handle pharmetika validation errors
        const responseData = error.response?.data;
        if (responseData?.data?.pharmetika_errors) {
          setApiErrors(responseData.data.pharmetika_errors);
        } else if (responseData?.message) {
          setApiErrors([{ field: 'general', message: responseData.message }]);
        }
      },
    });
  };

  // Get patient display name
  const getPatientName = (patient) => {
    if (!patient) return '';
    if (patient.name) return patient.name;
    if (patient.firstname || patient.lastname) {
      return `${patient.firstname || ''} ${patient.lastname || ''}`.trim();
    }
    return patient.email?.split('@')[0] || '';
  };

  if (isLoadingPatients || isLoadingMedications) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Format currency for display
  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return '$0.00';
    return `$${amount.toFixed(2)}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/orders')}
          className="p-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Create Order</h1>
          <p className="text-muted-foreground">Create a new patient order</p>
        </div>
      </div>

      {/* API Errors - Pharmetika Validation Errors */}
      {apiErrors.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-red-800 dark:text-red-200 mb-2">
                Missing Required Information for Pharmacy Submission
              </h3>
              <ul className="space-y-1">
                {apiErrors.map((error, index) => (
                  <li key={index} className="text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></span>
                    <span>
                      <span className="font-medium">{error.field.replace('patient.', 'Patient ').replace('provider.', 'Provider ').replace('_', ' ')}:</span>{' '}
                      {error.message}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-red-600 dark:text-red-400 mt-3">
                Please update the patient/provider profile with the required information before creating the order.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setApiErrors([])}
              className="p-1 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <ShoppingCart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Order Details</h2>
              <p className="text-sm text-muted-foreground">Basic order information</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Patient Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                Patient <span className="text-destructive">*</span>
              </label>
              <SearchableSelect
                options={patients}
                value={formData.patient_id}
                onChange={(value) => setFormData(prev => ({ ...prev, patient_id: value }))}
                placeholder="Search and select a patient"
                error={errors.patient_id}
                icon={User}
              />
              {errors.patient_id && (
                <p className="text-sm text-destructive">{errors.patient_id}</p>
              )}
            </div>

            {/* Due Date */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Due Date <span className="text-destructive">*</span>
              </label>
              <input
                type="date"
                name="due_date"
                value={formData.due_date}
                onChange={handleChange}
                className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                  errors.due_date ? 'border-destructive' : 'border-border'
                }`}
              />
              {errors.due_date && (
                <p className="text-sm text-destructive">{errors.due_date}</p>
              )}
            </div>

            {/* Total Refills */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-muted-foreground" />
                Total Refills
              </label>
              <input
                type="number"
                name="total_refills"
                min="0"
                max="12"
                value={formData.total_refills}
                onChange={handleChange}
                placeholder="0"
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
              <p className="text-xs text-muted-foreground">Number of automatic refills (0 for no refills)</p>
            </div>

            {/* Refill Interval - Only show if total_refills > 0 */}
            {parseInt(formData.total_refills) > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  Refill Interval <span className="text-destructive">*</span>
                </label>
                <select
                  name="refill_interval"
                  value={formData.refill_interval}
                  onChange={handleChange}
                  className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                    errors.refill_interval ? 'border-destructive' : 'border-border'
                  }`}
                >
                  <option value="">Select interval</option>
                  <option value="2_WEEKS">2 Weeks (14 days)</option>
                  <option value="4_WEEKS">4 Weeks (28 days)</option>
                  <option value="6_WEEKS">6 Weeks (42 days)</option>
                  <option value="8_WEEKS">8 Weeks (56 days)</option>
                  <option value="10_WEEKS">10 Weeks (70 days)</option>
                  <option value="12_WEEKS">12 Weeks (84 days)</option>
                </select>
                {errors.refill_interval && (
                  <p className="text-sm text-destructive">{errors.refill_interval}</p>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Shipping & Delivery Section */}
        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Truck className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Shipping & Delivery</h2>
              <p className="text-sm text-muted-foreground">Choose delivery type and shipping method</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Delivery Type */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <Home className="h-4 w-4 text-muted-foreground" />
                Delivery Type <span className="text-destructive">*</span>
              </label>
              <select
                name="delivery_type"
                value={formData.delivery_type}
                onChange={handleChange}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              >
                <option value="patient">Ship to Patient</option>
                <option value="clinic">Ship to Clinic</option>
              </select>
              <p className="text-xs text-muted-foreground">
                {formData.delivery_type === 'patient' ? "Deliver to patient's address" : "Deliver to provider's clinic"}
              </p>
            </div>

            {/* Shipping Method */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <Truck className="h-4 w-4 text-muted-foreground" />
                Shipping Method <span className="text-destructive">*</span>
              </label>
              <select
                name="shipping_method_id"
                value={formData.shipping_method_id}
                onChange={handleChange}
                disabled={isLoadingShipping}
                className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-50 ${
                  errors.shipping_method_id ? 'border-destructive' : 'border-border'
                }`}
              >
                <option value="">
                  {isLoadingShipping ? 'Loading shipping methods...' : 'Select shipping method'}
                </option>
                {shippingMethods.map(method => (
                  <option key={method.id} value={method.id}>
                    {method.customer_description}
                  </option>
                ))}
              </select>
              {errors.shipping_method_id && (
                <p className="text-sm text-destructive">{errors.shipping_method_id}</p>
              )}
              {requiresColdPack && (
                <p className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1">
                  <span className="inline-block h-2 w-2 rounded-full bg-blue-500"></span>
                  Selected medications require cold pack shipping
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                Notes
                <span className="text-xs text-muted-foreground font-normal">(Optional)</span>
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="e.g., Patient prefers morning delivery"
                maxLength={2000}
                rows={3}
                className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none"
              />
              <p className="text-xs text-muted-foreground text-right">
                {formData.notes.length}/2000 characters
              </p>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                <Pill className="h-5 w-5 text-emerald-500" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Order Items</h2>
                <p className="text-sm text-muted-foreground">Add medications to the order</p>
              </div>
            </div>
            <Button type="button" variant="outline" onClick={addItem}>
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={index} className="p-4 bg-muted/50 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">Item {index + 1}</span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Medication */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">
                      Medication <span className="text-destructive">*</span>
                    </label>
                    <select
                      value={item.medication_id}
                      onChange={(e) => handleItemChange(index, 'medication_id', e.target.value)}
                      className={`w-full h-10 px-3 rounded-xl border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                        errors[`items.${index}.medication_id`] ? 'border-destructive' : 'border-border'
                      }`}
                    >
                      <option value="">Select medication</option>
                      {medications.map(med => (
                        <option key={med.id} value={med.id}>
                          {med.name}
                        </option>
                      ))}
                    </select>
                    {errors[`items.${index}.medication_id`] && (
                      <p className="text-xs text-destructive">{errors[`items.${index}.medication_id`]}</p>
                    )}
                  </div>

                  {/* Date Prescribed */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Date Prescribed</label>
                    <input
                      type="date"
                      value={item.date_prescribed}
                      onChange={(e) => handleItemChange(index, 'date_prescribed', e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                  </div>

                  {/* RX Number - Added by Pharmetika */}
                  {/* <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">RX Number</label>
                    <input
                      type="text"
                      value={item.rx_number}
                      onChange={(e) => handleItemChange(index, 'rx_number', e.target.value)}
                      placeholder="Enter RX number"
                      className="w-full h-10 px-3 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                  </div> */}

                  {/* Lot Number - Added by Pharmetika */}
                  {/* <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Lot Number</label>
                    <input
                      type="text"
                      value={item.lot_number}
                      onChange={(e) => handleItemChange(index, 'lot_number', e.target.value)}
                      placeholder="Enter lot number"
                      className="w-full h-10 px-3 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                  </div> */}

                  {/* Sig (Directions) */}
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium text-foreground">Sig (Directions)</label>
                    <input
                      type="text"
                      value={item.sig}
                      onChange={(e) => handleItemChange(index, 'sig', e.target.value)}
                      placeholder="e.g., Take 1 tablet by mouth daily"
                      className="w-full h-10 px-3 rounded-xl border border-border bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    />
                  </div>
                </div>

                {/* Medication Info - Show when medication is selected */}
                <MedicationInfo medication={getSelectedMedication(item.medication_id)} />
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/orders')}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isCreating}>
            {isCreating ? (
              <>
                <LoadingSpinner size="sm" className="mr-2" />
                Creating...
              </>
            ) : (
              'Create Order'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
