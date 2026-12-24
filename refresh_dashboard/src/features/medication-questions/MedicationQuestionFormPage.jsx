import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2, FileText, CheckCircle, ListChecks, GripVertical, MessageSquare, Pill, ExternalLink, Search, ChevronDown, Hash } from 'lucide-react';
import { useMedicationQuestion, useCreateMedicationQuestion, useUpdateMedicationQuestion } from './hooks';
import { useMedications } from '@/features/medications/hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Input type options
const INPUT_TYPE_OPTIONS = [
  { value: 10, label: 'Text Input', icon: FileText, description: 'Free text answer' },
  { value: 20, label: 'Single Select', icon: CheckCircle, description: 'Choose one option' },
  { value: 30, label: 'Multi Select', icon: ListChecks, description: 'Choose multiple options' },
];

// Helper to generate value from label
const generateValue = (label) => {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 50);
};

export default function MedicationQuestionFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || (id && id !== 'add' ? 'view' : 'add');
  const isAddMode = mode === 'add' || id === 'add';
  const isEditMode = mode === 'edit';
  const isViewMode = mode === 'view';
  const questionId = isAddMode ? null : id;

  // Form state
  const [formData, setFormData] = useState({
    question: '',
    input_type: 20,
    is_required: 1,
    options: [],
    medication_id: '',
    sort_order: 1,
  });
  const [errors, setErrors] = useState({});
  const [medicationSearch, setMedicationSearch] = useState('');
  const [medicationDropdownOpen, setMedicationDropdownOpen] = useState(false);
  const medicationDropdownRef = useRef(null);

  // Queries and mutations
  const { data: questionResponse, isLoading: isLoadingQuestion } = useMedicationQuestion(questionId);
  const { mutate: createQuestion, isPending: isCreating } = useCreateMedicationQuestion();
  const { mutate: updateQuestion, isPending: isUpdating } = useUpdateMedicationQuestion();

  // Fetch medications to find associated program
  const { data: medicationsResponse } = useMedications();
  const medications = medicationsResponse?.data || [];

  const questionData = questionResponse?.data;

  // Find associated medication/program
  const associatedMedication = questionData?.medication_id
    ? medications.find(m => m.id === questionData.medication_id)
    : null;

  // Selected medication for form
  const selectedMedication = formData.medication_id
    ? medications.find(m => m.id === formData.medication_id)
    : null;

  // Filter medications based on search
  const filteredMedications = useMemo(() => {
    return medications
      .filter(m => {
        if (!medicationSearch.trim()) return true;
        const search = medicationSearch.toLowerCase();
        return m.name.toLowerCase().includes(search);
      })
      .slice(0, 5);
  }, [medications, medicationSearch]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicationDropdownRef.current && !medicationDropdownRef.current.contains(e.target)) {
        setMedicationDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Populate form when editing
  useEffect(() => {
    if (questionData && !isAddMode) {
      setFormData({
        question: questionData.question || '',
        input_type: questionData.input_type || 20,
        is_required: questionData.is_required ?? 1,
        options: questionData.options || [],
        medication_id: questionData.medication_id || '',
        sort_order: questionData.sort_order || 1,
      });
    }
  }, [questionData, isAddMode]);

  // Handle input changes
  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  // Handle input type change
  const handleInputTypeChange = (type) => {
    handleInputChange('input_type', type);
    // Clear options if switching to text input
    if (type === 10) {
      handleInputChange('options', []);
    }
  };

  // Add new option
  const addOption = () => {
    setFormData((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        { label: '', value: '', allows_text: false },
      ],
    }));
  };

  // Update option
  const updateOption = (index, field, value) => {
    setFormData((prev) => {
      const newOptions = [...prev.options];
      newOptions[index] = { ...newOptions[index], [field]: value };
      // Auto-generate value from label
      if (field === 'label') {
        newOptions[index].value = generateValue(value);
      }
      return { ...prev, options: newOptions };
    });
  };

  // Remove option
  const removeOption = (index) => {
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index),
    }));
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    if (!formData.question.trim()) {
      newErrors.question = 'Question is required';
    }
    if (!formData.medication_id) {
      newErrors.medication_id = 'Please select a medication program';
    }
    if (formData.input_type !== 10 && formData.options.length === 0) {
      newErrors.options = 'At least one option is required for select types';
    }
    if (formData.input_type !== 10) {
      formData.options.forEach((opt, i) => {
        if (!opt.label.trim()) {
          newErrors[`option_${i}`] = 'Option label is required';
        }
      });
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submit
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      question: formData.question.trim(),
      input_type: formData.input_type,
      is_required: formData.is_required ? 1 : 0,
      medication_id: formData.medication_id,
      sort_order: formData.sort_order || 1,
      options: formData.input_type === 10 ? [] : formData.options.map((opt) => ({
        label: opt.label.trim(),
        value: opt.value || generateValue(opt.label),
        allows_text: opt.allows_text,
      })),
    };

    if (isAddMode) {
      createQuestion(payload, {
        onSuccess: (response) => {
          if (response.code === 200) {
            navigate('/medication-questions');
          }
        },
      });
    } else {
      updateQuestion(
        { id: questionId, ...payload },
        {
          onSuccess: (response) => {
            if (response.code === 200) {
              navigate('/medication-questions');
            }
          },
        }
      );
    }
  };

  // Switch to edit mode
  const handleEdit = () => {
    navigate(`/medication-questions/${questionId}?mode=edit`);
  };

  if (isLoadingQuestion && !isAddMode) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!isAddMode && !questionData && !isLoadingQuestion) {
    return <ErrorMessage message="Question not found" />;
  }

  const isLoading = isCreating || isUpdating;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/medication-questions')}
            className="h-10 w-10 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isAddMode ? 'Add Question' : isEditMode ? 'Edit Question' : 'Question Details'}
            </h1>
            <p className="text-muted-foreground">
              {isAddMode ? 'Create a new medication question' : isEditMode ? 'Update question details' : 'View question information'}
            </p>
          </div>
        </div>
        {isViewMode && (
          <button
            onClick={handleEdit}
            className="flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
          >
            Edit Question
          </button>
        )}
      </div>

      {/* Associated Medication/Program Card */}
      {!isAddMode && associatedMedication && (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                {associatedMedication.image_url ? (
                  <img src={associatedMedication.image_url} alt={associatedMedication.name} className="h-full w-full object-cover" />
                ) : (
                  <Pill className="h-6 w-6 text-primary" />
                )}
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Associated Program</p>
                <p className="font-semibold text-foreground">{associatedMedication.name}</p>
                {associatedMedication.price && (
                  <p className="text-sm text-muted-foreground">${Number(associatedMedication.price).toFixed(2)}</p>
                )}
              </div>
            </div>
            <Link
              to={`/medications/${associatedMedication.id}`}
              className="flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
            >
              View Program
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main Card */}
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="p-6 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
            <h2 className="text-lg font-semibold text-foreground">Question Information</h2>
          </div>
          <div className="p-6 space-y-6">
            {/* Medication Program Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  <span className="flex items-center gap-2">
                    <Pill className="h-4 w-4 text-muted-foreground" />
                    Medication Program <span className="text-destructive">*</span>
                  </span>
                </label>
                {isViewMode ? (
                  <div className="h-12 px-4 rounded-xl border border-border bg-muted/30 flex items-center gap-3">
                    {selectedMedication ? (
                      <>
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                          {selectedMedication.image_url ? (
                            <img src={selectedMedication.image_url} alt={selectedMedication.name} className="h-full w-full object-cover" />
                          ) : (
                            <Pill className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <span className="text-foreground">{selectedMedication.name}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">No program selected</span>
                    )}
                  </div>
                ) : (
                  <div className="relative" ref={medicationDropdownRef}>
                    <div
                      onClick={() => !isLoading && setMedicationDropdownOpen(!medicationDropdownOpen)}
                      className={`w-full h-12 px-4 rounded-xl border bg-background flex items-center justify-between cursor-pointer transition-all ${
                        isLoading ? 'opacity-60 cursor-not-allowed' : 'hover:border-primary'
                      } ${errors.medication_id ? 'border-destructive' : 'border-border'}`}
                    >
                      {selectedMedication ? (
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                            {selectedMedication.image_url ? (
                              <img src={selectedMedication.image_url} alt={selectedMedication.name} className="h-full w-full object-cover" />
                            ) : (
                              <Pill className="h-4 w-4 text-primary" />
                            )}
                          </div>
                          <span className="text-foreground">{selectedMedication.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Select a program...</span>
                      )}
                      <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${medicationDropdownOpen ? 'rotate-180' : ''}`} />
                    </div>

                    {medicationDropdownOpen && (
                      <div className="absolute z-20 w-full mt-1 bg-background border border-border rounded-xl shadow-lg overflow-hidden">
                        {/* Search */}
                        <div className="p-2 border-b border-border">
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                              type="text"
                              value={medicationSearch}
                              onChange={(e) => setMedicationSearch(e.target.value)}
                              placeholder="Search programs..."
                              className="w-full h-9 pl-9 pr-3 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            />
                          </div>
                        </div>
                        {/* Options */}
                        <div className="max-h-[200px] overflow-y-auto">
                          {filteredMedications.length > 0 ? (
                            filteredMedications.map((med) => (
                              <button
                                key={med.id}
                                type="button"
                                onClick={() => {
                                  handleInputChange('medication_id', med.id);
                                  setMedicationDropdownOpen(false);
                                  setMedicationSearch('');
                                }}
                                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-muted text-left transition-colors"
                              >
                                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                                  {med.image_url ? (
                                    <img src={med.image_url} alt={med.name} className="h-full w-full object-cover" />
                                  ) : (
                                    <Pill className="h-4 w-4 text-primary" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate">{med.name}</p>
                                  {med.price && (
                                    <p className="text-xs text-muted-foreground">${Number(med.price).toFixed(2)}</p>
                                  )}
                                </div>
                                {formData.medication_id === med.id && (
                                  <CheckCircle className="h-4 w-4 text-primary shrink-0" />
                                )}
                              </button>
                            ))
                          ) : (
                            <div className="px-4 py-3 text-sm text-muted-foreground">
                              {medicationSearch ? `No programs found for "${medicationSearch}"` : 'No programs available'}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {errors.medication_id && (
                  <p className="mt-1 text-sm text-destructive">{errors.medication_id}</p>
                )}
              </div>

              {/* Sort Order */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  <span className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    Sort Order
                  </span>
                </label>
                {isViewMode ? (
                  <div className="h-12 px-4 rounded-xl border border-border bg-muted/30 flex items-center">
                    <span className="text-foreground">{formData.sort_order || 1}</span>
                  </div>
                ) : (
                  <input
                    type="number"
                    min="1"
                    value={formData.sort_order}
                    onChange={(e) => handleInputChange('sort_order', parseInt(e.target.value) || 1)}
                    disabled={isLoading}
                    className="w-full h-12 px-4 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                    placeholder="1"
                  />
                )}
                <p className="mt-1 text-xs text-muted-foreground">Lower numbers appear first</p>
              </div>
            </div>

            {/* Question Text */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Question <span className="text-destructive">*</span>
              </label>
              <textarea
                value={formData.question}
                onChange={(e) => handleInputChange('question', e.target.value)}
                disabled={isViewMode || isLoading}
                rows={3}
                className={`w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed resize-none ${
                  errors.question ? 'border-destructive' : 'border-border'
                }`}
                placeholder="Enter the question text..."
              />
              {errors.question && (
                <p className="mt-1 text-sm text-destructive">{errors.question}</p>
              )}
            </div>

            {/* Input Type */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Input Type <span className="text-destructive">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {INPUT_TYPE_OPTIONS.map((type) => {
                  const Icon = type.icon;
                  const isSelected = formData.input_type === type.value;
                  return (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => !isViewMode && !isLoading && handleInputTypeChange(type.value)}
                      disabled={isViewMode || isLoading}
                      className={`p-4 rounded-xl border-2 transition-all text-left disabled:cursor-not-allowed ${
                        isSelected
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/50 hover:bg-muted/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                          isSelected ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                        }`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{type.label}</p>
                          <p className="text-xs text-muted-foreground">{type.description}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Is Required Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-muted/30">
              <div>
                <p className="font-medium text-foreground">Required Question</p>
                <p className="text-sm text-muted-foreground">Users must answer this question</p>
              </div>
              <button
                type="button"
                onClick={() => !isViewMode && !isLoading && handleInputChange('is_required', formData.is_required ? 0 : 1)}
                disabled={isViewMode || isLoading}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:cursor-not-allowed ${
                  formData.is_required ? 'bg-primary' : 'bg-muted-foreground/30'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    formData.is_required ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Options Card (only for select types) */}
        {formData.input_type !== 10 && (
          <div className="bg-card rounded-2xl border border-border overflow-hidden">
            <div className="p-6 border-b border-border bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Answer Options</h2>
                <p className="text-sm text-muted-foreground">
                  Add options for users to choose from
                </p>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addOption}
                  disabled={isLoading}
                  className="flex items-center gap-2 h-9 px-3 rounded-lg bg-primary/10 text-primary font-medium hover:bg-primary/20 transition-colors disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  Add Option
                </button>
              )}
            </div>
            <div className="p-6">
              {errors.options && (
                <p className="mb-4 text-sm text-destructive">{errors.options}</p>
              )}
              {formData.options.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ListChecks className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p>No options added yet</p>
                  {!isViewMode && (
                    <p className="text-sm mt-1">Click "Add Option" to create answer choices</p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {formData.options.map((option, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 p-4 rounded-xl border border-border bg-muted/30"
                    >
                      <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-muted text-muted-foreground">
                        <GripVertical className="h-4 w-4" />
                      </div>
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {/* Label */}
                          <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1">
                              Label <span className="text-destructive">*</span>
                            </label>
                            <input
                              type="text"
                              value={option.label}
                              onChange={(e) => updateOption(index, 'label', e.target.value)}
                              disabled={isViewMode || isLoading}
                              className={`w-full h-10 px-3 rounded-lg border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                                errors[`option_${index}`] ? 'border-destructive' : 'border-border'
                              }`}
                              placeholder="Option label..."
                            />
                          </div>
                          {/* Value */}
                          <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1">
                              Value
                            </label>
                            <input
                              type="text"
                              value={option.value}
                              onChange={(e) => updateOption(index, 'value', e.target.value)}
                              disabled={isViewMode || isLoading}
                              className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                              placeholder="Auto-generated..."
                            />
                          </div>
                        </div>
                        {/* Allows Text Toggle */}
                        <div className="flex items-center justify-between py-2">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MessageSquare className="h-4 w-4" />
                            <span>Allow additional text input</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => !isViewMode && !isLoading && updateOption(index, 'allows_text', !option.allows_text)}
                            disabled={isViewMode || isLoading}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors disabled:cursor-not-allowed ${
                              option.allows_text ? 'bg-primary' : 'bg-muted-foreground/30'
                            }`}
                          >
                            <span
                              className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                                option.allows_text ? 'translate-x-5' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                      {!isViewMode && (
                        <button
                          type="button"
                          onClick={() => removeOption(index)}
                          disabled={isLoading}
                          className="h-10 w-10 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-60"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Submit Button */}
        {!isViewMode && (
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => navigate('/medication-questions')}
              disabled={isLoading}
              className="h-11 px-6 rounded-xl border border-border text-foreground font-medium hover:bg-muted transition-colors disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 h-11 px-6 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" />
                  {isAddMode ? 'Creating...' : 'Saving...'}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {isAddMode ? 'Create Question' : 'Save Changes'}
                </>
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
