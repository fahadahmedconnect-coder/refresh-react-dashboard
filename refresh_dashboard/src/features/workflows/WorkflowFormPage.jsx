import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  useSensor,
  useSensors,
  PointerSensor,
  useDroppable,
  closestCenter,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  Workflow,
  Plus,
  Trash2,
  Zap,
  Clock,
  Bell,
  Mail,
  MessageSquare,
  Smartphone,
  ChevronDown,
  GripVertical,
  AlertCircle,
  CheckCircle,
  Type,
  MapPin,
  ToggleLeft,
  ToggleRight,
  ArrowRight,
  ArrowDown,
  X,
  Copy,
  Settings,
  Play,
  Target,
} from 'lucide-react';
import { useWorkflow, useStepTypes, useCreateWorkflow, useUpdateWorkflow } from './hooks';
import { useLocations } from '@/features/locations/hooks';
import { Button } from '@/shared/components/ui';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

// Step type configurations
const STEP_TYPE_CONFIG = {
  trigger: {
    icon: Zap,
    label: 'Trigger',
    description: 'Start the workflow',
    color: 'indigo',
    bgClass: 'bg-indigo-50 dark:bg-indigo-900/20',
    borderClass: 'border-indigo-300 dark:border-indigo-700',
    iconBgClass: 'bg-indigo-100 dark:bg-indigo-900/40',
    iconClass: 'text-indigo-600 dark:text-indigo-400',
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400',
    ringClass: 'ring-indigo-500',
    gradient: 'from-indigo-500 to-indigo-600',
  },
  delay: {
    icon: Clock,
    label: 'Delay',
    description: 'Wait before next step',
    color: 'amber',
    bgClass: 'bg-amber-50 dark:bg-amber-900/20',
    borderClass: 'border-amber-300 dark:border-amber-700',
    iconBgClass: 'bg-amber-100 dark:bg-amber-900/40',
    iconClass: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
    ringClass: 'ring-amber-500',
    gradient: 'from-amber-500 to-amber-600',
  },
  action: {
    icon: Bell,
    label: 'Action',
    description: 'Send notification',
    color: 'emerald',
    bgClass: 'bg-emerald-50 dark:bg-emerald-900/20',
    borderClass: 'border-emerald-300 dark:border-emerald-700',
    iconBgClass: 'bg-emerald-100 dark:bg-emerald-900/40',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
    ringClass: 'ring-emerald-500',
    gradient: 'from-emerald-500 to-emerald-600',
  },
};

// Action type icons
const ACTION_TYPE_ICONS = {
  send_push: Smartphone,
  send_sms: MessageSquare,
  send_email: Mail,
};

// Delay presets
const DELAY_PRESETS = [
  { label: '5 min', value: 5 },
  { label: '15 min', value: 15 },
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '2 hours', value: 120 },
  { label: '6 hours', value: 360 },
  { label: '12 hours', value: 720 },
  { label: '1 day', value: 1440 },
  { label: '2 days', value: 2880 },
  { label: '3 days', value: 4320 },
  { label: '1 week', value: 10080 },
];

// Format delay minutes to readable string
const formatDelay = (minutes) => {
  if (!minutes) return '';
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) {
    const hours = Math.floor(minutes / 60);
    return `${hours}h`;
  }
  const days = Math.floor(minutes / 1440);
  return `${days}d`;
};

// Generate unique ID
const generateId = () => `step_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Draggable Palette Item
function PaletteItem({ type, config }) {
  const Icon = config.icon;
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: `palette-${type}`,
    data: { type: 'palette', stepType: type },
  });

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={`
        relative p-4 rounded-xl border-2 border-dashed cursor-grab active:cursor-grabbing
        transition-all duration-200 group
        ${isDragging ? 'opacity-50 scale-95' : 'hover:scale-[1.02]'}
        ${config.borderClass} ${config.bgClass}
        hover:border-solid hover:shadow-lg
      `}
    >
      <div className="flex items-center gap-3">
        <div className={`h-10 w-10 rounded-xl ${config.iconBgClass} flex items-center justify-center shadow-sm`}>
          <Icon className={`h-5 w-5 ${config.iconClass}`} />
        </div>
        <div>
          <p className="font-semibold text-foreground">{config.label}</p>
          <p className="text-xs text-muted-foreground">{config.description}</p>
        </div>
      </div>
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
    </div>
  );
}

// Sortable Step Card in Flow
function SortableStepCard({ step, index, isLast, isSelected, onClick, onDelete, canDelete, stepTypes }) {
  const config = STEP_TYPE_CONFIG[step.step_type];
  const Icon = config.icon;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: step.id,
    data: { type: 'flow', step },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  // Get step summary
  const getStepSummary = () => {
    if (step.step_type === 'trigger') {
      const triggers = stepTypes?.data?.triggers || stepTypes?.triggers || [];
      const trigger = triggers.find(t => t.value === step.config?.type);
      return trigger?.label || 'Select trigger...';
    }
    if (step.step_type === 'delay') {
      return step.config?.delay_minutes ? `Wait ${formatDelay(step.config.delay_minutes)}` : 'Set duration...';
    }
    if (step.step_type === 'action') {
      const actions = stepTypes?.data?.actions || stepTypes?.actions || [];
      const action = actions.find(a => a.value === step.config?.action_type);
      return action?.label || 'Select action...';
    }
    return '';
  };

  return (
    <div className="relative">
      {/* Step Card */}
      <div
        ref={setNodeRef}
        style={style}
        className={`
          relative rounded-xl border-2 overflow-hidden transition-all duration-200
          ${isDragging ? 'opacity-50 scale-95 z-50' : ''}
          ${isSelected ? `ring-2 ${config.ringClass} ring-offset-2` : ''}
          ${config.borderClass} ${config.bgClass}
          hover:shadow-lg cursor-pointer group
        `}
        onClick={onClick}
      >
        <div className="flex items-center gap-3 p-4">
          {/* Drag Handle */}
          <div
            {...attributes}
            {...listeners}
            className="p-1 rounded-lg cursor-grab active:cursor-grabbing hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-5 w-5 text-muted-foreground" />
          </div>

          {/* Icon */}
          <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${config.gradient} flex items-center justify-center shadow-md`}>
            <Icon className="h-5 w-5 text-white" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold uppercase tracking-wider ${config.iconClass}`}>
                {config.label}
              </span>
              <span className="text-xs text-muted-foreground">Step {index + 1}</span>
            </div>
            <p className="text-sm font-medium text-foreground truncate mt-0.5">
              {getStepSummary()}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClick();
              }}
              className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              <Settings className="h-4 w-4 text-muted-foreground" />
            </button>
            {canDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="p-1.5 rounded-lg hover:bg-destructive/20 transition-colors"
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Connection Arrow */}
      {!isLast && (
        <div className="flex justify-center py-2">
          <div className="flex flex-col items-center">
            <div className="w-0.5 h-4 bg-gradient-to-b from-border to-muted-foreground/30" />
            <ArrowDown className="h-4 w-4 text-muted-foreground -mt-1" />
          </div>
        </div>
      )}
    </div>
  );
}

// Drop Zone Component
function DropZone({ isOver, children }) {
  const { setNodeRef } = useDroppable({
    id: 'flow-dropzone',
  });

  return (
    <div
      ref={setNodeRef}
      className={`
        min-h-[400px] rounded-2xl border-2 border-dashed transition-all duration-300 p-6
        ${isOver
          ? 'border-primary bg-primary/5 scale-[1.01]'
          : 'border-border bg-muted/20'
        }
      `}
    >
      {children}
    </div>
  );
}

// Drag Overlay Item
function DragOverlayItem({ stepType }) {
  const config = STEP_TYPE_CONFIG[stepType];
  const Icon = config.icon;

  return (
    <div className={`
      p-4 rounded-xl border-2 shadow-2xl rotate-3 scale-105
      ${config.borderClass} ${config.bgClass}
    `}>
      <div className="flex items-center gap-3">
        <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${config.gradient} flex items-center justify-center shadow-md`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="font-semibold text-foreground">{config.label}</p>
          <p className="text-xs text-muted-foreground">{config.description}</p>
        </div>
      </div>
    </div>
  );
}

// Variable Picker Component
function VariablePicker({ variables, onInsert }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle empty variables
  if (!variables || Object.keys(variables).length === 0) {
    return null;
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-border bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <Copy className="h-3.5 w-3.5" />
        Variables
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 right-0 w-72 bg-card border border-border rounded-xl shadow-lg overflow-hidden">
          <div className="p-2 max-h-64 overflow-y-auto">
            {Object.entries(variables).map(([category, vars]) => (
              <div key={category} className="mb-2">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider px-2 py-1">
                  {category}
                </p>
                <div className="space-y-0.5">
                  {vars.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => {
                        onInsert(v.name);
                        setIsOpen(false);
                      }}
                      className="w-full text-left px-2 py-1.5 text-sm rounded-lg hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-foreground truncate">{v.description}</span>
                        <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0">
                          {v.name}
                        </code>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Step Configuration Panel
function StepConfigPanel({ step, stepTypes, onUpdate, onClose }) {
  const config = STEP_TYPE_CONFIG[step.step_type];
  const Icon = config.icon;

  const triggerTypes = stepTypes?.data?.triggers || stepTypes?.triggers || [];
  const actionTypes = stepTypes?.data?.actions || stepTypes?.actions || [];
  const variables = stepTypes?.data?.variables || stepTypes?.variables || {};

  const handleConfigChange = (field, value) => {
    onUpdate({
      ...step,
      config: { ...step.config, [field]: value },
    });
  };

  const messageRef = useRef(null);
  const titleRef = useRef(null);
  const subjectRef = useRef(null);
  const bodyRef = useRef(null);

  const insertVariable = (variable, fieldRef, fieldName) => {
    const field = fieldRef?.current;
    if (field) {
      const start = field.selectionStart;
      const end = field.selectionEnd;
      const currentValue = step.config[fieldName] || '';
      const newValue = currentValue.substring(0, start) + variable + currentValue.substring(end);
      handleConfigChange(fieldName, newValue);
      setTimeout(() => {
        field.selectionStart = field.selectionEnd = start + variable.length;
        field.focus();
      }, 0);
    } else {
      handleConfigChange(fieldName, (step.config[fieldName] || '') + variable);
    }
  };

  return (
    <div className="bg-card rounded-2xl border border-border shadow-lg overflow-hidden">
      {/* Header */}
      <div className={`px-5 py-4 ${config.bgClass} border-b ${config.borderClass} flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${config.gradient} flex items-center justify-center shadow-md`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Configure {config.label}</h3>
            <p className="text-xs text-muted-foreground">{config.description}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
        >
          <X className="h-5 w-5 text-muted-foreground" />
        </button>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Trigger Config */}
        {step.step_type === 'trigger' && (
          <div>
            <label className="text-sm font-medium text-foreground mb-2 block">
              When this event happens:
            </label>
            <select
              value={step.config?.type || ''}
              onChange={(e) => handleConfigChange('type', e.target.value)}
              className="w-full h-11 px-4 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              <option value="">Select trigger event...</option>
              {triggerTypes.map((trigger) => (
                <option key={trigger.value} value={trigger.value}>
                  {trigger.label}
                </option>
              ))}
            </select>
            {step.config?.type && (
              <p className="text-xs text-muted-foreground mt-2">
                {triggerTypes.find(t => t.value === step.config.type)?.description}
              </p>
            )}
          </div>
        )}

        {/* Delay Config */}
        {step.step_type === 'delay' && (
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground mb-2 block">
              Wait duration:
            </label>
            {/* Presets */}
            <div className="flex flex-wrap gap-2">
              {DELAY_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleConfigChange('delay_minutes', preset.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    step.config?.delay_minutes === preset.value
                      ? 'bg-amber-500 text-white shadow-md'
                      : 'bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/40 dark:text-amber-400 dark:hover:bg-amber-900/60'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {/* Custom input */}
            <div className="flex items-center gap-2 pt-2">
              <span className="text-sm text-muted-foreground">Custom:</span>
              <input
                type="number"
                min="1"
                value={step.config?.delay_minutes || ''}
                onChange={(e) => handleConfigChange('delay_minutes', parseInt(e.target.value) || 0)}
                placeholder="Minutes"
                className="w-24 h-9 px-3 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <span className="text-sm text-muted-foreground">minutes</span>
            </div>
          </div>
        )}

        {/* Action Config */}
        {step.step_type === 'action' && (
          <div className="space-y-4">
            {/* Action Type */}
            <div>
              <label className="text-sm font-medium text-foreground mb-3 block">
                Action type:
              </label>
              <div className="grid grid-cols-3 gap-3">
                {actionTypes.map((action) => {
                  const ActionIcon = ACTION_TYPE_ICONS[action.value] || Bell;
                  return (
                    <button
                      key={action.value}
                      type="button"
                      onClick={() => handleConfigChange('action_type', action.value)}
                      className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                        step.config?.action_type === action.value
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 shadow-md'
                          : 'border-border hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-900/10'
                      }`}
                    >
                      <ActionIcon className={`h-6 w-6 ${
                        step.config?.action_type === action.value
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-muted-foreground'
                      }`} />
                      <span className={`text-sm font-medium ${
                        step.config?.action_type === action.value
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-muted-foreground'
                      }`}>
                        {action.label?.replace('Send ', '')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Push Notification Fields */}
            {step.config?.action_type === 'send_push' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">Title</label>
                    {/* <VariablePicker
                      variables={variables}
                      onInsert={(v) => insertVariable(v, titleRef, 'title')}
                    /> */}
                  </div>
                  <input
                    ref={titleRef}
                    type="text"
                    value={step.config?.title || ''}
                    onChange={(e) => handleConfigChange('title', e.target.value)}
                    placeholder="Notification title..."
                    className="w-full h-11 px-4 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">Message</label>
                    {/* <VariablePicker
                      variables={variables}
                      onInsert={(v) => insertVariable(v, messageRef, 'message')}
                    /> */}
                  </div>
                  <textarea
                    ref={messageRef}
                    value={step.config?.message || ''}
                    onChange={(e) => handleConfigChange('message', e.target.value)}
                    placeholder="Notification message..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                  />
                </div>
              </>
            )}

            {/* SMS Fields */}
            {step.config?.action_type === 'send_sms' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-foreground">Message</label>
                  {/* <VariablePicker
                    variables={variables}
                    onInsert={(v) => insertVariable(v, messageRef, 'message')}
                  /> */}
                </div>
                <textarea
                  ref={messageRef}
                  value={step.config?.message || ''}
                  onChange={(e) => handleConfigChange('message', e.target.value)}
                  placeholder="SMS message..."
                  rows={3}
                  maxLength={160}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                />
                <div className="flex items-center justify-between mt-2">
                  <p className="text-xs text-muted-foreground">SMS limited to 160 characters</p>
                  <span className={`text-xs font-medium ${
                    (step.config?.message?.length || 0) > 140
                      ? (step.config?.message?.length || 0) > 160
                        ? 'text-destructive'
                        : 'text-amber-600'
                      : 'text-muted-foreground'
                  }`}>
                    {step.config?.message?.length || 0}/160
                  </span>
                </div>
              </div>
            )}

            {/* Email Fields */}
            {step.config?.action_type === 'send_email' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">Subject</label>
                    {/* <VariablePicker
                      variables={variables}
                      onInsert={(v) => insertVariable(v, subjectRef, 'subject')}
                    /> */}
                  </div>
                  <input
                    ref={subjectRef}
                    type="text"
                    value={step.config?.subject || ''}
                    onChange={(e) => handleConfigChange('subject', e.target.value)}
                    placeholder="Email subject..."
                    className="w-full h-11 px-4 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-foreground">Body</label>
                    {/* <VariablePicker
                      variables={variables}
                      onInsert={(v) => insertVariable(v, bodyRef, 'body')}
                    /> */}
                  </div>
                  <textarea
                    ref={bodyRef}
                    value={step.config?.body || ''}
                    onChange={(e) => handleConfigChange('body', e.target.value)}
                    placeholder="Email body (HTML supported)..."
                    rows={5}
                    className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none font-mono text-xs"
                  />
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function WorkflowFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const { data: workflowResponse, isLoading: isLoadingWorkflow } = useWorkflow(id);
  const { data: stepTypesResponse, isLoading: isLoadingStepTypes } = useStepTypes();
  const { data: locationsResponse } = useLocations();
  const { mutate: createWorkflow, isPending: isCreating } = useCreateWorkflow();
  const { mutate: updateWorkflow, isPending: isUpdating } = useUpdateWorkflow();

  const locations = locationsResponse?.data || [];
  const isPending = isCreating || isUpdating;

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    location_id: '',
    is_active: true,
  });

  const [steps, setSteps] = useState([]);
  const [selectedStepId, setSelectedStepId] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [isOverDropZone, setIsOverDropZone] = useState(false);
  const [errors, setErrors] = useState({});

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Load workflow data when editing
  useEffect(() => {
    if (workflowResponse?.data) {
      const workflow = workflowResponse.data;
      setFormData({
        name: workflow.name || '',
        description: workflow.description || '',
        location_id: workflow.location_id?.toString() || '',
        is_active: workflow.is_active ?? true,
      });
      if (workflow.steps?.length > 0) {
        setSteps(workflow.steps.map((s, i) => ({
          id: generateId(),
          step_order: s.step_order,
          step_type: s.step_type,
          config: s.config || {},
          next_step_order: s.next_step_order,
        })));
      }
    }
  }, [workflowResponse]);

  const selectedStep = useMemo(() => {
    return steps.find(s => s.id === selectedStepId);
  }, [steps, selectedStepId]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleStepUpdate = (updatedStep) => {
    setSteps((prev) => prev.map(s => s.id === updatedStep.id ? updatedStep : s));
  };

  const handleDeleteStep = (stepId) => {
    setSteps((prev) => prev.filter(s => s.id !== stepId));
    if (selectedStepId === stepId) {
      setSelectedStepId(null);
    }
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragOver = (event) => {
    const { over } = event;
    setIsOverDropZone(over?.id === 'flow-dropzone');
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);
    setIsOverDropZone(false);

    if (!over) return;

    const activeData = active.data.current;

    // Dragging from palette to drop zone
    if (activeData?.type === 'palette' && over.id === 'flow-dropzone') {
      const newStep = {
        id: generateId(),
        step_order: steps.length + 1,
        step_type: activeData.stepType,
        config: {},
        next_step_order: null,
      };
      setSteps((prev) => [...prev, newStep]);
      setSelectedStepId(newStep.id);
      return;
    }

    // Dragging from palette to an existing step (insert after)
    if (activeData?.type === 'palette' && typeof over.id === 'string' && over.id.startsWith('step_')) {
      const overIndex = steps.findIndex(s => s.id === over.id);
      const newStep = {
        id: generateId(),
        step_order: overIndex + 2,
        step_type: activeData.stepType,
        config: {},
        next_step_order: null,
      };
      setSteps((prev) => {
        const newSteps = [...prev];
        newSteps.splice(overIndex + 1, 0, newStep);
        return newSteps;
      });
      setSelectedStepId(newStep.id);
      return;
    }

    // Reordering within the flow
    if (activeData?.type === 'flow' && active.id !== over.id) {
      const oldIndex = steps.findIndex(s => s.id === active.id);
      const newIndex = steps.findIndex(s => s.id === over.id);
      if (oldIndex !== -1 && newIndex !== -1) {
        setSteps((prev) => arrayMove(prev, oldIndex, newIndex));
      }
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Workflow name is required';
    }

    if (steps.length === 0) {
      newErrors.steps = 'Add at least one step to the workflow';
    }

    // Check for at least one trigger
    const hasTrigger = steps.some((s) => s.step_type === 'trigger');
    if (steps.length > 0 && !hasTrigger) {
      newErrors.steps = 'Workflow must have at least one trigger';
    }

    // Validate each step
    steps.forEach((step, i) => {
      if (step.step_type === 'trigger' && !step.config?.type) {
        newErrors[`step_${i}`] = 'Please select a trigger type';
      }
      if (step.step_type === 'delay' && !step.config?.delay_minutes) {
        newErrors[`step_${i}`] = 'Please set a delay duration';
      }
      if (step.step_type === 'action') {
        if (!step.config?.action_type) {
          newErrors[`step_${i}`] = 'Please select an action type';
        } else if (step.config.action_type === 'send_push' && (!step.config.title || !step.config.message)) {
          newErrors[`step_${i}`] = 'Push notification requires title and message';
        } else if (step.config.action_type === 'send_sms' && !step.config.message) {
          newErrors[`step_${i}`] = 'SMS requires a message';
        } else if (step.config.action_type === 'send_email' && (!step.config.subject || !step.config.body)) {
          newErrors[`step_${i}`] = 'Email requires subject and body';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validate()) return;

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim() || null,
      location_id: formData.location_id ? parseInt(formData.location_id) : null,
      is_active: formData.is_active,
      steps: steps.map((s, i) => ({
        step_order: i + 1,
        step_type: s.step_type,
        config: s.config,
        next_step_order: i < steps.length - 1 ? i + 2 : null,
      })),
    };

    if (isEditMode) {
      updateWorkflow({ id: parseInt(id), ...payload }, {
        onSuccess: () => navigate('/workflows'),
      });
    } else {
      createWorkflow(payload, {
        onSuccess: () => navigate('/workflows'),
      });
    }
  };

  if ((isEditMode && isLoadingWorkflow) || isLoadingStepTypes) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Get the dragged item type for overlay
  const getDraggedItemType = () => {
    if (!activeId) return null;
    if (typeof activeId === 'string' && activeId.startsWith('palette-')) {
      return activeId.replace('palette-', '');
    }
    const step = steps.find(s => s.id === activeId);
    return step?.step_type;
  };

  const draggedType = getDraggedItemType();

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="max-w-7xl">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/workflows')}
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">Back to Workflows</span>
          </button>
          <h1 className="text-2xl font-bold text-foreground">
            {isEditMode ? 'Edit Workflow' : 'Create Workflow'}
          </h1>
          <p className="text-muted-foreground mt-1">
            Drag and drop steps to build your automation flow
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Basic Info Card */}
          <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden mb-6">
            <div className="bg-gradient-to-r from-primary/10 to-primary/5 px-6 py-4 flex items-center gap-4 border-b border-border/50">
              <div className="h-10 w-10 rounded-xl bg-white shadow-sm flex items-center justify-center">
                <Workflow className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="font-semibold text-foreground">Workflow Details</h2>
                <p className="text-sm text-muted-foreground">Basic information</p>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Name */}
                <div className="lg:col-span-2 space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Type className="h-4 w-4 text-muted-foreground" />
                    Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    placeholder="e.g., Order Confirmation"
                    className={`w-full h-11 px-4 rounded-xl border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all ${
                      errors.name ? 'border-destructive' : 'border-border'
                    }`}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Location */}
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    Location
                  </label>
                  <select
                    value={formData.location_id}
                    onChange={(e) => handleChange('location_id', e.target.value)}
                    className="w-full h-11 px-4 rounded-xl border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Global (All)</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Active Status */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Status</label>
                  <button
                    type="button"
                    onClick={() => handleChange('is_active', !formData.is_active)}
                    className={`w-full h-11 px-4 rounded-xl border flex items-center gap-3 transition-all ${
                      formData.is_active
                        ? 'border-green-300 bg-green-50 dark:bg-green-900/20 dark:border-green-800'
                        : 'border-border bg-background'
                    }`}
                  >
                    {formData.is_active ? (
                      <ToggleRight className="h-5 w-5 text-green-600" />
                    ) : (
                      <ToggleLeft className="h-5 w-5 text-muted-foreground" />
                    )}
                    <span className={`text-sm font-medium ${formData.is_active ? 'text-green-700 dark:text-green-400' : 'text-muted-foreground'}`}>
                      {formData.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Description */}
              <div className="mt-4 space-y-2">
                <label className="text-sm font-medium text-foreground">Description</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => handleChange('description', e.target.value)}
                  placeholder="What does this workflow do?"
                  className="w-full h-11 px-4 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            </div>
          </div>

          {/* Workflow Builder */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Step Palette */}
            <div className="lg:col-span-3">
              <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden sticky top-6">
                <div className="px-5 py-4 border-b border-border/50">
                  <h3 className="font-semibold text-foreground">Step Palette</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Drag steps to the canvas</p>
                </div>
                <div className="p-4 space-y-3">
                  <SortableContext items={['palette-trigger', 'palette-delay', 'palette-action']} strategy={verticalListSortingStrategy}>
                    {Object.entries(STEP_TYPE_CONFIG).map(([type, config]) => (
                      <PaletteItem key={type} type={type} config={config} />
                    ))}
                  </SortableContext>
                </div>
              </div>
            </div>

            {/* Flow Canvas */}
            <div className="lg:col-span-5">
              <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
                <div className="px-5 py-4 border-b border-border/50 flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-foreground">Workflow Flow</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {steps.length} step{steps.length !== 1 ? 's' : ''} • Click to configure
                    </p>
                  </div>
                  {steps.length > 0 && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                      <Play className="h-3 w-3" />
                      Preview
                    </div>
                  )}
                </div>

                <div className="p-5">
                  {errors.steps && (
                    <div className="mb-4 p-3 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-destructive" />
                      <p className="text-sm text-destructive">{errors.steps}</p>
                    </div>
                  )}

                  <DropZone isOver={isOverDropZone}>
                    {steps.length === 0 ? (
                      <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center">
                        <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
                          <Target className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <h4 className="font-semibold text-foreground mb-1">Drop steps here</h4>
                        <p className="text-sm text-muted-foreground max-w-xs">
                          Drag steps from the palette to build your workflow automation
                        </p>
                      </div>
                    ) : (
                      <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                        <div className="space-y-0">
                          {steps.map((step, index) => (
                            <SortableStepCard
                              key={step.id}
                              step={step}
                              index={index}
                              isLast={index === steps.length - 1}
                              isSelected={step.id === selectedStepId}
                              onClick={() => setSelectedStepId(step.id)}
                              onDelete={() => handleDeleteStep(step.id)}
                              canDelete={true}
                              stepTypes={stepTypesResponse}
                            />
                          ))}
                        </div>

                        {/* End Node */}
                        <div className="flex justify-center pt-4">
                          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                            <CheckCircle className="h-4 w-4" />
                            <span className="text-sm font-medium">End</span>
                          </div>
                        </div>
                      </SortableContext>
                    )}
                  </DropZone>
                </div>
              </div>
            </div>

            {/* Configuration Panel */}
            <div className="lg:col-span-4">
              {selectedStep ? (
                <StepConfigPanel
                  step={selectedStep}
                  stepTypes={stepTypesResponse}
                  onUpdate={handleStepUpdate}
                  onClose={() => setSelectedStepId(null)}
                />
              ) : (
                <div className="bg-card rounded-2xl shadow-sm border border-border/50 overflow-hidden">
                  <div className="px-5 py-4 border-b border-border/50">
                    <h3 className="font-semibold text-foreground">Configuration</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Select a step to configure</p>
                  </div>
                  <div className="p-8 text-center">
                    <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                      <Settings className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground text-sm">
                      Click on a step in the flow to configure its settings
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/workflows')}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  {isEditMode ? 'Saving...' : 'Creating...'}
                </>
              ) : (
                isEditMode ? 'Save Changes' : 'Create Workflow'
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Drag Overlay */}
      <DragOverlay>
        {draggedType && <DragOverlayItem stepType={draggedType} />}
      </DragOverlay>
    </DndContext>
  );
}
