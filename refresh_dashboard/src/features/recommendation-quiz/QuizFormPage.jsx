import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { HelpCircle, ArrowLeft, Save, Loader2, Plus, Trash2, GripVertical, Tag, Check, Pill, X, Search, ChevronDown, Sparkles } from 'lucide-react';
import { useQuizQuestion, useCreateQuizQuestion, useUpdateQuizQuestion, useSearchRecommendationTags, useCreateRecommendationTag, useMedicationsByTags } from './hooks';
import { useMedications, useUpdateMedication } from '@/features/medications/hooks';
import { useDebounce } from '@/shared/hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Tag categories
const TAG_CATEGORIES = [
  { value: 'goals', label: 'Goals' },
  { value: 'symptoms', label: 'Symptoms' },
  { value: 'demographics', label: 'Demographics' },
  { value: 'preferences', label: 'Preferences' },
  { value: 'custom', label: 'Custom' },
];

// Input type options (single or multi select only)
const INPUT_TYPE_OPTIONS = [
  { value: 20, label: 'Single Select' },
  { value: 30, label: 'Multi Select' },
];

// Empty option template - single tag per option
const EMPTY_OPTION = { label: '', value: '', tag: '' };

export default function QuizFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode') || (id ? 'view' : 'add');
  const isViewMode = mode === 'view';
  const isEditMode = mode === 'edit';
  const isAddMode = !id;

  const [formData, setFormData] = useState({
    question: '',
    input_type: 20,
    sort_order: 1,
    is_active: true,
    options: [{ ...EMPTY_OPTION }],
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [tagInput, setTagInput] = useState({});
  const [tagSearch, setTagSearch] = useState({});
  const [tagDropdownOpen, setTagDropdownOpen] = useState({});
  const [activeTagSearch, setActiveTagSearch] = useState(''); // For server-side search
  const tagDropdownRefs = useRef({});

  // Debounce the active search for server-side API call
  const debouncedTagSearch = useDebounce(activeTagSearch, 300);

  // Create Tag Modal State
  const [createTagModal, setCreateTagModal] = useState({
    isOpen: false,
    optionIndex: null,
    tagName: '',
    tagLabel: '',
    category: 'goals',
    selectedMedications: [],
    medSearch: '',
  });

  const { data: response, isLoading, error } = useQuizQuestion(id);
  const { mutate: createQuestion, isPending: isCreating } = useCreateQuizQuestion();
  const { mutate: updateQuestion, isPending: isUpdating } = useUpdateQuizQuestion();
  const { data: tagsResponse, isFetching: isSearchingTags } = useSearchRecommendationTags(debouncedTagSearch);
  const { mutate: createTag, isPending: isCreatingTag } = useCreateRecommendationTag();
  const { data: medicationsResponse } = useMedications();
  const { mutate: updateMedication } = useUpdateMedication();

  const allMedications = medicationsResponse?.data || [];

  const question = response?.data;
  const isSaving = isCreating || isUpdating;
  // Handle different API response structures (data.rows or data array)
  const availableTags = tagsResponse?.data?.rows || tagsResponse?.data || (Array.isArray(tagsResponse) ? tagsResponse : []);

  // Collect all selected tags from all options for medication preview
  const allSelectedTags = useMemo(() => {
    const tags = new Set();
    formData.options.forEach(opt => {
      if (opt.tag) tags.add(opt.tag);
    });
    return Array.from(tags);
  }, [formData.options]);

  const { data: matchingMedsResponse } = useMedicationsByTags(allSelectedTags);
  const matchingMedications = matchingMedsResponse?.data || [];

  useEffect(() => {
    if (question && (isEditMode || isViewMode)) {
      // Convert tags array to single tag for each option
      const convertedOptions = question.options?.map(opt => ({
        ...opt,
        tag: opt.tags?.[0] || opt.tag || '',
      })) || [{ ...EMPTY_OPTION }];

      setFormData({
        question: question.question || '',
        input_type: question.input_type || 20,
        sort_order: question.sort_order || 1,
        is_active: question.is_active ?? true,
        options: convertedOptions.length > 0 ? convertedOptions : [{ ...EMPTY_OPTION }],
      });
    }
  }, [question, isEditMode, isViewMode]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      let anyDropdownClosed = false;
      Object.keys(tagDropdownRefs.current).forEach(key => {
        if (tagDropdownRefs.current[key] && !tagDropdownRefs.current[key].contains(e.target)) {
          if (tagDropdownOpen[key]) {
            anyDropdownClosed = true;
          }
          setTagDropdownOpen(prev => ({ ...prev, [key]: false }));
        }
      });
      if (anyDropdownClosed) {
        setActiveTagSearch(''); // Reset server search when dropdown closes
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [tagDropdownOpen]);

  // Get filtered tags for an option (single tag) - now uses server-side search results
  const getFilteredTags = (optionIndex, currentTag) => {
    // Filter out already selected tag and limit results
    return availableTags
      .filter(tagObj => tagObj.name !== currentTag)
      .slice(0, 10);
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.question.trim()) {
      newErrors.question = 'Question is required';
    }

    const validOptions = formData.options.filter(opt => opt.label.trim() && opt.value.trim());
    if (validOptions.length < 2) {
      newErrors.options = 'At least 2 options are required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? Number(value) : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleBlur = (e) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleOptionChange = (index, field, value) => {
    setFormData((prev) => {
      const newOptions = [...prev.options];
      newOptions[index] = { ...newOptions[index], [field]: value };

      // Auto-generate value from label if value is empty
      if (field === 'label' && !newOptions[index].value) {
        newOptions[index].value = value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      }

      return { ...prev, options: newOptions };
    });
  };

  const addOption = () => {
    setFormData((prev) => ({
      ...prev,
      options: [...prev.options, { ...EMPTY_OPTION }],
    }));
  };

  const removeOption = (index) => {
    if (formData.options.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index),
    }));
  };

  // Open create tag modal
  const openCreateTagModal = (index) => {
    const inputValue = tagInput[index]?.trim() || '';
    const tagName = inputValue.toLowerCase().replace(/[^a-z0-9_]/g, '_');

    setCreateTagModal({
      isOpen: true,
      optionIndex: index,
      tagName: tagName,
      tagLabel: inputValue,
      category: 'goals',
      selectedMedications: [],
      medSearch: '',
    });
    setTagInput((prev) => ({ ...prev, [index]: '' }));
  };

  // Handle create tag submit
  const handleCreateTagSubmit = async () => {
    const { optionIndex, tagName, tagLabel, category, selectedMedications } = createTagModal;

    if (!tagName) return;

    // Create the tag
    createTag(
      {
        name: tagName,
        label: tagLabel || tagName,
        category,
        is_active: true,
      },
      {
        onSuccess: () => {
          // Update selected medications with this tag
          selectedMedications.forEach((medId) => {
            const medication = allMedications.find(m => m.id === medId);
            if (medication) {
              const existingTags = medication.recommendation_tags || [];
              if (!existingTags.includes(tagName)) {
                updateMedication({
                  id: medId,
                  recommendation_tags: [...existingTags, tagName],
                });
              }
            }
          });

          // Set tag on the option
          setFormData((prev) => {
            const newOptions = [...prev.options];
            newOptions[optionIndex] = {
              ...newOptions[optionIndex],
              tag: tagName,
            };
            return { ...prev, options: newOptions };
          });

          // Close modal
          setCreateTagModal(prev => ({ ...prev, isOpen: false }));
        },
      }
    );
  };

  const handleTagKeyDown = (index, e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const tagName = tagInput[index]?.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
      if (tagName) {
        // Check if tag exists
        const existingTag = availableTags.find(t => t.name === tagName);
        if (existingTag) {
          // Tag exists, just assign it
          setFormData((prev) => {
            const newOptions = [...prev.options];
            newOptions[index] = {
              ...newOptions[index],
              tag: tagName,
            };
            return { ...prev, options: newOptions };
          });
          setTagInput((prev) => ({ ...prev, [index]: '' }));
        } else {
          // New tag - open modal
          openCreateTagModal(index);
        }
      }
      setTagInput((prev) => ({ ...prev, [index]: '' }));
    }
  };

  const removeTag = (optionIndex) => {
    setFormData((prev) => {
      const newOptions = [...prev.options];
      newOptions[optionIndex] = {
        ...newOptions[optionIndex],
        tag: '',
      };
      return { ...prev, options: newOptions };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const validOptions = formData.options
      .filter(opt => opt.label.trim() && opt.value.trim())
      .map(opt => ({
        label: opt.label.trim(),
        value: opt.value.trim(),
        // Convert single tag to array for API (backwards compatible)
        tags: opt.tag ? [opt.tag] : [],
      }));

    const payload = {
      question: formData.question.trim(),
      input_type: formData.input_type,
      sort_order: formData.sort_order,
      is_active: formData.is_active,
      options: validOptions,
    };

    if (isEditMode && id) {
      updateQuestion(
        { id, ...payload },
        {
          onSuccess: () => {
            navigate('/recommendation-quiz');
          },
        }
      );
    } else {
      createQuestion(payload, {
        onSuccess: () => {
          navigate('/recommendation-quiz');
        },
      });
    }
  };

  if (isLoading && id) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error && id) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/recommendation-quiz')}
          className="p-2 rounded-xl hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <HelpCircle className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isAddMode ? 'Add Question' : isEditMode ? 'Edit Question' : 'View Question'}
            </h1>
            <p className="text-muted-foreground">
              {isAddMode ? 'Create a new quiz question' : `Question #${question?.sort_order}`}
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6">
          {/* Question */}
          <div className="space-y-2">
            <label htmlFor="question" className="block text-sm font-medium text-foreground">
              Question <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="question"
              name="question"
              value={formData.question}
              onChange={handleChange}
              onBlur={handleBlur}
              disabled={isViewMode}
              placeholder="e.g., What is your primary health goal?"
              className={`w-full h-11 px-4 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                errors.question && touched.question ? 'border-red-500' : 'border-border'
              }`}
            />
            {errors.question && touched.question && (
              <p className="text-sm text-red-500">{errors.question}</p>
            )}
          </div>

          {/* Input Type, Sort Order, Status Row */}
          <div className="grid grid-cols-3 gap-4">
            {/* Input Type */}
            <div className="space-y-2">
              <label htmlFor="input_type" className="block text-sm font-medium text-foreground">
                Input Type
              </label>
              <select
                id="input_type"
                name="input_type"
                value={formData.input_type}
                onChange={handleChange}
                disabled={isViewMode}
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {INPUT_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Order */}
            <div className="space-y-2">
              <label htmlFor="sort_order" className="block text-sm font-medium text-foreground">
                Sort Order
              </label>
              <input
                type="number"
                id="sort_order"
                name="sort_order"
                value={formData.sort_order}
                onChange={handleChange}
                disabled={isViewMode}
                min="1"
                className="w-full h-11 px-4 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              />
            </div>

            {/* Status */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-foreground">Status</label>
              <label className="flex items-center gap-3 h-11 px-4 rounded-xl border border-border bg-background cursor-pointer">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleChange}
                  disabled={isViewMode}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary/20 disabled:opacity-60"
                />
                <span className="text-sm text-foreground">Active</span>
              </label>
            </div>
          </div>
        </div>

        {/* Options Section */}
        <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Options</h2>
              {!isViewMode && (
                <Button type="button" variant="outline" size="sm" onClick={addOption}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add Option
                </Button>
              )}
            </div>

            {errors.options && (
              <p className="text-sm text-red-500">{errors.options}</p>
            )}

            <div className="space-y-4">
              {formData.options.map((option, index) => (
                <div key={index} className="flex gap-3 p-4 bg-muted/50 rounded-xl">
                  {/* Drag Handle */}
                  <div className="flex items-center justify-center pt-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground" />
                  </div>

                  <div className="flex-1 space-y-3">
                    {/* Label & Value Row */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-muted-foreground">
                          Label
                        </label>
                        <input
                          type="text"
                          value={option.label}
                          onChange={(e) => handleOptionChange(index, 'label', e.target.value)}
                          disabled={isViewMode}
                          placeholder="e.g., Weight Loss"
                          className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-muted-foreground">
                          Value
                        </label>
                        <input
                          type="text"
                          value={option.value}
                          onChange={(e) => handleOptionChange(index, 'value', e.target.value)}
                          disabled={isViewMode}
                          placeholder="e.g., weight_loss"
                          className="w-full h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                    </div>

                    {/* Tag (Single) */}
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-muted-foreground flex items-center gap-1">
                        <Tag className="h-3 w-3" />
                        Tag <span className="text-muted-foreground/60">(one per option)</span>
                      </label>

                      {/* Show selected tag or search dropdown */}
                      {option.tag ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-medium">
                            {availableTags.find(t => t.name === option.tag)?.label || option.tag}
                            {!isViewMode && (
                              <button
                                type="button"
                                onClick={() => removeTag(index)}
                                className="hover:opacity-70"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </span>
                        </div>
                      ) : !isViewMode ? (
                        <div className="flex gap-2">
                          <div
                            className="relative flex-1"
                            ref={(el) => tagDropdownRefs.current[index] = el}
                          >
                            <div className="relative">
                              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                              <input
                                type="text"
                                value={tagSearch[index] || ''}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  setTagSearch(prev => ({ ...prev, [index]: value }));
                                  setActiveTagSearch(value); // Trigger server-side search
                                  setTagDropdownOpen(prev => ({ ...prev, [index]: true }));
                                }}
                                onFocus={() => {
                                  setTagDropdownOpen(prev => ({ ...prev, [index]: true }));
                                  setActiveTagSearch(tagSearch[index] || ''); // Refresh on focus
                                }}
                                placeholder="Search tags..."
                                className="w-full h-8 pl-7 pr-7 rounded-lg border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                              />
                              {isSearchingTags ? (
                                <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground animate-spin" />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setTagDropdownOpen(prev => ({ ...prev, [index]: !prev[index] }))}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                >
                                  <ChevronDown className={`h-3 w-3 transition-transform ${tagDropdownOpen[index] ? 'rotate-180' : ''}`} />
                                </button>
                              )}
                            </div>

                            {/* Dropdown List */}
                            {tagDropdownOpen[index] && (
                              <div className="absolute z-10 w-full mt-1 bg-background border border-border rounded-lg shadow-lg overflow-hidden">
                                {getFilteredTags(index, option.tag).length > 0 ? (
                                  <ul className="py-1 max-h-[150px] overflow-y-auto">
                                    {getFilteredTags(index, option.tag).map((tagObj) => (
                                      <li key={tagObj.id}>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setFormData((prev) => {
                                              const newOptions = [...prev.options];
                                              newOptions[index] = {
                                                ...newOptions[index],
                                                tag: tagObj.name,
                                              };
                                              return { ...prev, options: newOptions };
                                            });
                                            setTagSearch(prev => ({ ...prev, [index]: '' }));
                                            setActiveTagSearch(''); // Reset server search
                                            setTagDropdownOpen(prev => ({ ...prev, [index]: false }));
                                          }}
                                          className="w-full px-3 py-1.5 text-left text-xs hover:bg-muted flex items-center justify-between"
                                        >
                                          <span className="font-medium text-foreground">{tagObj.label || tagObj.name}</span>
                                          {tagObj.category && (
                                            <span className="text-muted-foreground">({tagObj.category})</span>
                                          )}
                                        </button>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <div className="px-3 py-2 text-xs text-muted-foreground">
                                    {isSearchingTags ? 'Searching...' : (tagSearch[index] ? 'No tags found' : 'No tags available')}
                                  </div>
                                )}
                                {/* Create new tag option - disabled, use /recommendation-tags to manage tags */}
                                {/* <button
                                  type="button"
                                  onClick={() => {
                                    setTagDropdownOpen(prev => ({ ...prev, [index]: false }));
                                    openCreateTagModal(index);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs border-t border-border bg-muted/30 hover:bg-muted flex items-center gap-1.5 text-primary font-medium"
                                >
                                  <Plus className="h-3 w-3" />
                                  Create new tag
                                </button> */}
                              </div>
                            )}
                          </div>
                          {/* New tag button - disabled, use /recommendation-tags to manage tags */}
                          {/* <button
                            type="button"
                            onClick={() => openCreateTagModal(index)}
                            className="flex items-center gap-1 h-8 px-3 rounded-lg border border-dashed border-primary/50 bg-primary/5 text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                          >
                            <Plus className="h-3 w-3" />
                            New
                          </button> */}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground p-2 rounded-lg border border-dashed border-border">
                          No tag selected
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Remove Button */}
                  {!isViewMode && formData.options.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      className="p-2 h-fit rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

        {/* Medications Preview */}
        {allSelectedTags.length > 0 && (
          <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Pill className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Matching Medications</h2>
              <span className="text-sm text-muted-foreground">
                ({matchingMedications.length} programs match selected tags)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-3">
              <span className="text-xs text-muted-foreground mr-2">Selected tags:</span>
              {allSelectedTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
            {matchingMedications.length > 0 ? (
              <div className="grid gap-2">
                {matchingMedications.slice(0, 5).map((med) => (
                  <div
                    key={med.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                  >
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                      {med.image_url ? (
                        <img src={med.image_url} alt={med.name} className="h-full w-full object-cover" />
                      ) : (
                        <Pill className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground truncate">{med.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{med.description}</p>
                    </div>
                    {med.price && (
                      <span className="text-sm font-medium text-foreground">${med.price}</span>
                    )}
                  </div>
                ))}
                {matchingMedications.length > 5 && (
                  <p className="text-sm text-muted-foreground text-center pt-2">
                    +{matchingMedications.length - 5} more medications
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No medications have these tags yet. Add tags to medications to create recommendations.
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        {!isViewMode && (
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isEditMode ? 'Updating...' : 'Creating...'}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {isEditMode ? 'Update Question' : 'Create Question'}
                </>
              )}
            </Button>
            <Button type="button" variant="outline" onClick={() => navigate('/recommendation-quiz')}>
              Cancel
            </Button>
          </div>
        )}

        {isViewMode && (
          <div className="flex items-center gap-3">
            <Button onClick={() => navigate(`/recommendation-quiz/${id}?mode=edit`)}>
              Edit Question
            </Button>
            <Button variant="outline" onClick={() => navigate('/recommendation-quiz')}>
              Back to List
            </Button>
          </div>
        )}
      </form>

      {/* Create Tag Modal - disabled, use /recommendation-tags to manage tags */}
      {/* {createTagModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setCreateTagModal(prev => ({ ...prev, isOpen: false }))}
          />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden">
            ...
          </div>
        </div>
      )} */}
    </div>
  );
}
