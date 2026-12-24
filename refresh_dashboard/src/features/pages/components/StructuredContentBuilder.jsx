import { Plus, Trash2, GripVertical, Layers, ListOrdered, HelpCircle } from 'lucide-react';

/**
 * StructuredContentBuilder - Modern visual editor for structured page content
 */
export function StructuredContentBuilder({ value, onChange, disabled }) {
  const content = value || {
    title: '',
    options: [],
  };

  const updateContent = (updates) => {
    onChange({ ...content, ...updates });
  };

  const addOption = () => {
    const newOption = {
      _key: `option_${Date.now()}`, // Stable key for React rendering
      id: '',
      title: '',
      steps: [],
    };
    updateContent({
      options: [...(content.options || []), newOption],
    });
  };

  const updateOption = (index, updates) => {
    const newOptions = [...(content.options || [])];
    newOptions[index] = { ...newOptions[index], ...updates };
    updateContent({ options: newOptions });
  };

  const removeOption = (index) => {
    const newOptions = [...(content.options || [])];
    newOptions.splice(index, 1);
    updateContent({ options: newOptions });
  };

  const addStep = (optionIndex) => {
    const option = content.options[optionIndex];
    const newStep = {
      _key: `step_${Date.now()}`, // Stable key for React rendering
      step: (option.steps?.length || 0) + 1,
      title: '',
      description: '',
    };
    const newSteps = [...(option.steps || []), newStep];
    updateOption(optionIndex, { steps: newSteps });
  };

  const updateStep = (optionIndex, stepIndex, updates) => {
    const option = content.options[optionIndex];
    const newSteps = [...(option.steps || [])];
    newSteps[stepIndex] = { ...newSteps[stepIndex], ...updates };
    updateOption(optionIndex, { steps: newSteps });
  };

  const removeStep = (optionIndex, stepIndex) => {
    const option = content.options[optionIndex];
    const newSteps = [...(option.steps || [])];
    newSteps.splice(stepIndex, 1);
    newSteps.forEach((step, idx) => {
      step.step = idx + 1;
    });
    updateOption(optionIndex, { steps: newSteps });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Content Title */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
          Section Title
          <span className="text-xs text-muted-foreground font-normal">(displayed as main heading)</span>
        </label>
        <input
          type="text"
          placeholder="e.g., How to Earn Points"
          value={content.title || ''}
          onChange={(e) => updateContent({ title: e.target.value })}
          disabled={disabled}
          className="w-full rounded-xl border border-border bg-background h-11 sm:h-12 px-3 sm:px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      {/* Divider */}
      <div className="border-t border-dashed border-border" />

      {/* Options Section */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 sm:h-7 sm:w-7 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-primary" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                Options
              </span>
              <span className="text-xs text-white bg-primary/80 px-2 py-0.5 rounded-full">
                {content.options?.length || 0}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={addOption}
            disabled={disabled}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-sm text-primary bg-primary/10 hover:bg-primary/20 font-medium transition-colors disabled:opacity-50 w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Add Option
          </button>
        </div>

        {/* Options List */}
        <div className="space-y-3 sm:space-y-4">
          {content.options?.map((option, optionIndex) => (
            <div
              key={option._key || optionIndex}
              className="bg-card border border-border rounded-xl overflow-hidden shadow-sm"
            >
              {/* Option Header */}
              <div className="bg-gradient-to-r from-slate-50 to-slate-100/50 dark:from-slate-800/50 dark:to-slate-900/30 px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-2 sm:gap-3 border-b border-border/50">
                <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="text-[10px] sm:text-xs font-bold text-primary">{optionIndex + 1}</span>
                </div>
                <span className="text-xs sm:text-sm font-medium text-foreground">
                  Option {optionIndex + 1}
                </span>
                {option.title && (
                  <span className="hidden sm:inline text-xs text-muted-foreground truncate max-w-[150px]">
                    — {option.title}
                  </span>
                )}
                <div className="ml-auto">
                  <button
                    type="button"
                    onClick={() => removeOption(optionIndex)}
                    disabled={disabled}
                    className="p-1.5 sm:p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                    title="Remove option"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Option Body */}
              <div className="p-3 sm:p-4 space-y-4 sm:space-y-5">
                {/* Option ID & Title */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="text-xs font-medium text-foreground flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1.5">
                      Option ID
                      <span className="text-muted-foreground font-normal">(unique identifier)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., refer_friend"
                      value={option.id || ''}
                      onChange={(e) => updateOption(optionIndex, { id: e.target.value })}
                      disabled={disabled}
                      className="w-full rounded-lg border border-border bg-background h-10 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 font-mono"
                    />
                  </div>
                  <div className="space-y-1.5 sm:space-y-2">
                    <label className="text-xs font-medium text-foreground flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1.5">
                      Option Title
                      <span className="text-muted-foreground font-normal">(display name)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g., Refer a Friend"
                      value={option.title || ''}
                      onChange={(e) => updateOption(optionIndex, { title: e.target.value })}
                      disabled={disabled}
                      className="w-full rounded-lg border border-border bg-background h-10 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-border/70" />

                {/* Steps Section */}
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-0">
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 sm:h-6 sm:w-6 rounded-md bg-amber-500/10 flex items-center justify-center shrink-0">
                        <ListOrdered className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-600" />
                      </div>
                      <span className="text-xs sm:text-sm font-medium text-foreground">
                        Steps
                      </span>
                      <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        {option.steps?.length || 0}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addStep(optionIndex)}
                      disabled={disabled}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md text-xs text-amber-700 bg-amber-500/10 hover:bg-amber-500/20 font-medium transition-colors disabled:opacity-50 w-full sm:w-auto"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Step
                    </button>
                  </div>

                  {/* Steps List */}
                  <div className="space-y-2 sm:space-y-3">
                    {option.steps?.map((step, stepIndex) => (
                      <div
                        key={step._key || stepIndex}
                        className="p-3 sm:p-4 bg-muted/30 rounded-xl border border-border/50"
                      >
                        {/* Step Header - Mobile: number and delete inline */}
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0 shadow-sm">
                              <span className="text-xs sm:text-sm font-bold text-primary">
                                {step.step}
                              </span>
                            </div>
                            <span className="text-xs font-medium text-muted-foreground sm:hidden">
                              Step {step.step}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeStep(optionIndex, stepIndex)}
                            disabled={disabled}
                            className="p-1.5 sm:p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                            title="Remove step"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Step Fields */}
                        <div className="space-y-3">
                          <div className="space-y-1.5">
                            <label className="text-xs text-muted-foreground">Step Title</label>
                            <input
                              type="text"
                              placeholder="What should the user do?"
                              value={step.title || ''}
                              onChange={(e) => updateStep(optionIndex, stepIndex, { title: e.target.value })}
                              disabled={disabled}
                              className="w-full rounded-lg border border-border bg-background h-9 sm:h-10 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs text-muted-foreground">Description</label>
                            <textarea
                              placeholder="Provide more details about this step..."
                              value={step.description || ''}
                              onChange={(e) => updateStep(optionIndex, stepIndex, { description: e.target.value })}
                              disabled={disabled}
                              rows={2}
                              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    {!option.steps?.length && (
                      <div className="text-center py-5 sm:py-6 bg-muted/20 rounded-xl border border-dashed border-border">
                        <ListOrdered className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground/50 mx-auto mb-2" />
                        <p className="text-xs sm:text-sm text-muted-foreground mb-3">
                          No steps added to this option yet
                        </p>
                        <button
                          type="button"
                          onClick={() => addStep(optionIndex)}
                          disabled={disabled}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-primary bg-primary/10 hover:bg-primary/20 font-medium transition-colors disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add First Step
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {!content.options?.length && (
          <div className="border-2 border-dashed border-border rounded-xl sm:rounded-2xl p-6 sm:p-10 text-center bg-muted/10">
            <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <Layers className="h-6 w-6 sm:h-7 sm:w-7 text-primary" />
            </div>
            <h4 className="text-sm sm:text-base font-semibold text-foreground mb-2">
              No options added yet
            </h4>
            <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-5 max-w-sm mx-auto">
              Options allow you to organize content into categories, each with its own set of step-by-step instructions.
            </p>
            <button
              type="button"
              onClick={addOption}
              disabled={disabled}
              className="inline-flex items-center gap-2 px-4 sm:px-5 h-10 sm:h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 shadow-sm w-full sm:w-auto justify-center"
            >
              <Plus className="h-4 w-4" />
              Create First Option
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
