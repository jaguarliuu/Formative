'use client';

import React, { useState, useCallback, useMemo } from 'react';
import type {
  DynamicFormSchema,
  FormField,
  FormSection,
  FormState,
  FormFieldValue,
  FormOption,
  FieldCondition
} from '@/types/form';

// ============================================
// Icons
// ============================================

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const ChevronUpIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="18 15 12 9 6 15" />
  </svg>
);

const SparkleIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 3L13.5 8.5L19 10L13.5 11.5L12 17L10.5 11.5L5 10L10.5 8.5L12 3Z" />
  </svg>
);

// ============================================
// Field Components
// ============================================

interface FieldProps {
  field: FormField;
  value: FormFieldValue;
  error?: string;
  touched: boolean;
  onChange: (value: FormFieldValue) => void;
  onBlur: () => void;
}

// 文本输入
const TextField: React.FC<FieldProps> = ({ field, value, error, touched, onChange, onBlur }) => (
  <input
    type="text"
    value={(value as string) || ''}
    onChange={(e) => onChange(e.target.value)}
    onBlur={onBlur}
    placeholder={field.placeholder}
    className={`
      w-full px-4 py-3 rounded-xl border bg-white
      text-gray-800 placeholder:text-gray-400
      transition-all duration-200
      ${touched && error
        ? 'border-red-300 focus:ring-2 focus:ring-red-100'
        : 'border-gray-200 hover:border-gray-300 focus:border-gray-400 focus:ring-2 focus:ring-gray-100'
      }
      outline-none
    `}
  />
);

// 多行文本
const TextareaField: React.FC<FieldProps> = ({ field, value, error, touched, onChange, onBlur }) => (
  <textarea
    value={(value as string) || ''}
    onChange={(e) => onChange(e.target.value)}
    onBlur={onBlur}
    placeholder={field.placeholder}
    rows={field.rows || 4}
    className={`
      w-full px-4 py-3 rounded-xl border bg-white resize-none
      text-gray-800 placeholder:text-gray-400
      transition-all duration-200
      ${touched && error
        ? 'border-red-300 focus:ring-2 focus:ring-red-100'
        : 'border-gray-200 hover:border-gray-300 focus:border-gray-400 focus:ring-2 focus:ring-gray-100'
      }
      outline-none
    `}
  />
);

// 单选按钮组
const RadioField: React.FC<FieldProps> = ({ field, value, onChange }) => (
  <div className="space-y-2">
    {field.options?.map((option) => (
      <label
        key={option.value}
        className={`
          flex items-start gap-3 p-4 rounded-xl border cursor-pointer
          transition-all duration-200
          ${value === option.value
            ? 'border-gray-800 bg-gray-50'
            : 'border-gray-200 hover:border-gray-300 bg-white'
          }
        `}
      >
        <div className={`
          w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5
          transition-all duration-200
          ${value === option.value ? 'border-gray-800 bg-gray-800' : 'border-gray-300'}
        `}>
          {value === option.value && (
            <div className="w-2 h-2 rounded-full bg-white" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${value === option.value ? 'text-gray-900' : 'text-gray-700'}`}>
              {option.label}
            </span>
            {option.recommended && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 text-xs font-medium">
                <SparkleIcon />
                推荐
              </span>
            )}
          </div>
          {option.description && (
            <p className="mt-1 text-sm text-gray-500">{option.description}</p>
          )}
        </div>
        <input
          type="radio"
          name={field.id}
          value={option.value}
          checked={value === option.value}
          onChange={() => onChange(option.value)}
          className="sr-only"
        />
      </label>
    ))}
  </div>
);

// 多选复选框组
const CheckboxField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const selectedValues = (value as string[]) || [];

  const handleToggle = (optionValue: string) => {
    const newValues = selectedValues.includes(optionValue)
      ? selectedValues.filter((v) => v !== optionValue)
      : [...selectedValues, optionValue];
    onChange(newValues);
  };

  return (
    <div className="space-y-2">
      {field.options?.map((option) => {
        const isSelected = selectedValues.includes(option.value);
        return (
          <label
            key={option.value}
            className={`
              flex items-start gap-3 p-4 rounded-xl border cursor-pointer
              transition-all duration-200
              ${isSelected
                ? 'border-gray-800 bg-gray-50'
                : 'border-gray-200 hover:border-gray-300 bg-white'
              }
            `}
          >
            <div className={`
              w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 mt-0.5
              transition-all duration-200
              ${isSelected ? 'border-gray-800 bg-gray-800' : 'border-gray-300'}
            `}>
              {isSelected && (
                <span className="text-white">
                  <CheckIcon />
                </span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                  {option.label}
                </span>
                {option.recommended && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 text-xs font-medium">
                    <SparkleIcon />
                    推荐
                  </span>
                )}
              </div>
              {option.description && (
                <p className="mt-1 text-sm text-gray-500">{option.description}</p>
              )}
            </div>
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => handleToggle(option.value)}
              className="sr-only"
            />
          </label>
        );
      })}
    </div>
  );
};

// 下拉选择
const SelectField: React.FC<FieldProps> = ({ field, value, error, touched, onChange, onBlur }) => (
  <div className="relative">
    <select
      value={(value as string) || ''}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      className={`
        w-full px-4 py-3 rounded-xl border bg-white appearance-none
        text-gray-800 cursor-pointer
        transition-all duration-200
        ${touched && error
          ? 'border-red-300 focus:ring-2 focus:ring-red-100'
          : 'border-gray-200 hover:border-gray-300 focus:border-gray-400 focus:ring-2 focus:ring-gray-100'
        }
        outline-none pr-10
      `}
    >
      <option value="">{field.placeholder || '请选择...'}</option>
      {field.options?.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label} {option.recommended ? '(推荐)' : ''}
        </option>
      ))}
    </select>
    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
      <ChevronDownIcon />
    </div>
  </div>
);

// 多选下拉（简化版，使用 checkbox 样式）
const MultiselectField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectedValues = (value as string[]) || [];

  const handleToggle = (optionValue: string) => {
    const newValues = selectedValues.includes(optionValue)
      ? selectedValues.filter((v) => v !== optionValue)
      : [...selectedValues, optionValue];
    onChange(newValues);
  };

  const selectedLabels = field.options
    ?.filter((opt) => selectedValues.includes(opt.value))
    .map((opt) => opt.label)
    .join(', ');

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          w-full px-4 py-3 rounded-xl border bg-white text-left
          transition-all duration-200
          ${isOpen
            ? 'border-gray-400 ring-2 ring-gray-100'
            : 'border-gray-200 hover:border-gray-300'
          }
          outline-none
        `}
      >
        <span className={selectedLabels ? 'text-gray-800' : 'text-gray-400'}>
          {selectedLabels || field.placeholder || '请选择...'}
        </span>
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
          {isOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </span>
      </button>

      {isOpen && (
        <div className="absolute z-10 w-full mt-2 py-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
          {field.options?.map((option) => {
            const isSelected = selectedValues.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => handleToggle(option.value)}
                className={`
                  w-full px-4 py-2.5 text-left flex items-center gap-3
                  transition-colors duration-150
                  ${isSelected ? 'bg-gray-50' : 'hover:bg-gray-50'}
                `}
              >
                <div className={`
                  w-4 h-4 rounded border flex items-center justify-center flex-shrink-0
                  ${isSelected ? 'border-gray-800 bg-gray-800' : 'border-gray-300'}
                `}>
                  {isSelected && (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>
                <span className={`text-sm ${isSelected ? 'text-gray-900 font-medium' : 'text-gray-700'}`}>
                  {option.label}
                </span>
                {option.recommended && (
                  <span className="ml-auto text-xs text-amber-600 font-medium">推荐</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// 标签输入
const TagsField: React.FC<FieldProps> = ({ field, value, onChange }) => {
  const [inputValue, setInputValue] = useState('');
  const tags = (value as string[]) || [];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newTag = inputValue.trim();
      if (newTag && !tags.includes(newTag)) {
        if (!field.maxTags || tags.length < field.maxTags) {
          onChange([...tags, newTag]);
        }
      }
      setInputValue('');
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((tag) => tag !== tagToRemove));
  };

  const addSuggestion = (suggestion: string) => {
    if (!tags.includes(suggestion)) {
      if (!field.maxTags || tags.length < field.maxTags) {
        onChange([...tags, suggestion]);
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-gray-200 bg-white min-h-[48px]">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-gray-100 text-sm text-gray-700"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={tags.length === 0 ? field.placeholder : '继续添加...'}
          className="flex-1 min-w-[120px] bg-transparent border-none outline-none text-sm text-gray-800 placeholder:text-gray-400"
        />
      </div>

      {field.tagSuggestions && field.tagSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {field.tagSuggestions
            .filter((s) => !tags.includes(s))
            .slice(0, 6)
            .map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => addSuggestion(suggestion)}
                className="px-3 py-1 rounded-lg border border-dashed border-gray-300 text-sm text-gray-500 hover:border-gray-400 hover:text-gray-700 transition-colors"
              >
                + {suggestion}
              </button>
            ))}
        </div>
      )}
    </div>
  );
};

// 数字输入
const NumberField: React.FC<FieldProps> = ({ field, value, error, touched, onChange, onBlur }) => (
  <input
    type="number"
    value={(value as number) ?? ''}
    onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
    onBlur={onBlur}
    placeholder={field.placeholder}
    min={field.validation?.min}
    max={field.validation?.max}
    className={`
      w-full px-4 py-3 rounded-xl border bg-white
      text-gray-800 placeholder:text-gray-400
      transition-all duration-200
      ${touched && error
        ? 'border-red-300 focus:ring-2 focus:ring-red-100'
        : 'border-gray-200 hover:border-gray-300 focus:border-gray-400 focus:ring-2 focus:ring-gray-100'
      }
      outline-none
    `}
  />
);

// ============================================
// Field Wrapper
// ============================================

interface FormFieldWrapperProps {
  field: FormField;
  value: FormFieldValue;
  error?: string;
  touched: boolean;
  onChange: (value: FormFieldValue) => void;
  onBlur: () => void;
}

const FormFieldWrapper: React.FC<FormFieldWrapperProps> = ({
  field,
  value,
  error,
  touched,
  onChange,
  onBlur
}) => {
  // 非输入类型字段
  if (field.type === 'divider') {
    return <hr className="border-gray-200 my-4" />;
  }

  if (field.type === 'heading') {
    return (
      <h3 className="text-lg font-semibold text-gray-800 mt-6 mb-2">
        {field.label}
      </h3>
    );
  }

  // 渲染对应类型的字段
  const renderField = () => {
    const props: FieldProps = { field, value, error, touched, onChange, onBlur };

    switch (field.type) {
      case 'text':
        return <TextField {...props} />;
      case 'textarea':
      case 'richtext':
        return <TextareaField {...props} />;
      case 'number':
        return <NumberField {...props} />;
      case 'radio':
        return <RadioField {...props} />;
      case 'checkbox':
        return <CheckboxField {...props} />;
      case 'select':
        return <SelectField {...props} />;
      case 'multiselect':
        return <MultiselectField {...props} />;
      case 'tags':
        return <TagsField {...props} />;
      default:
        return <TextField {...props} />;
    }
  };

  const widthClass = {
    full: 'col-span-full',
    half: 'col-span-1',
    third: 'col-span-1 lg:col-span-1'
  }[field.width || 'full'];

  return (
    <div className={`${widthClass} space-y-2`}>
      <label className="block">
        <span className="text-sm font-medium text-gray-700">
          {field.label}
          {field.validation?.required && (
            <span className="text-red-400 ml-1">*</span>
          )}
        </span>
        {field.description && (
          <p className="mt-1 text-sm text-gray-500">{field.description}</p>
        )}
      </label>

      {renderField()}

      {touched && error && (
        <p className="text-sm text-red-500">{error}</p>
      )}
    </div>
  );
};

// ============================================
// Section Component
// ============================================

interface FormSectionProps {
  section: FormSection;
  formState: FormState;
  onChange: (fieldId: string, value: FormFieldValue) => void;
  onBlur: (fieldId: string) => void;
  shouldShowField: (field: FormField) => boolean;
}

const FormSectionComponent: React.FC<FormSectionProps> = ({
  section,
  formState,
  onChange,
  onBlur,
  shouldShowField
}) => {
  const [isCollapsed, setIsCollapsed] = useState(section.defaultCollapsed || false);

  const visibleFields = section.fields.filter(shouldShowField);

  if (visibleFields.length === 0) return null;

  return (
    <div className="space-y-4">
      {section.title && (
        <div
          className={`flex items-center justify-between ${section.collapsible ? 'cursor-pointer' : ''}`}
          onClick={() => section.collapsible && setIsCollapsed(!isCollapsed)}
        >
          <div>
            <h3 className="text-base font-semibold text-gray-800">{section.title}</h3>
            {section.description && (
              <p className="mt-0.5 text-sm text-gray-500">{section.description}</p>
            )}
          </div>
          {section.collapsible && (
            <button type="button" className="text-gray-400 hover:text-gray-600 transition-colors">
              {isCollapsed ? <ChevronDownIcon /> : <ChevronUpIcon />}
            </button>
          )}
        </div>
      )}

      {!isCollapsed && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleFields.map((field) => (
            <FormFieldWrapper
              key={field.id}
              field={field}
              value={formState.values[field.id]}
              error={formState.errors[field.id]}
              touched={formState.touched[field.id] || false}
              onChange={(value) => onChange(field.id, value)}
              onBlur={() => onBlur(field.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================
// Main Dynamic Form Component
// ============================================

export interface DynamicFormProps {
  schema: DynamicFormSchema;
  onSubmit: (values: Record<string, FormFieldValue>) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
}

export const DynamicForm: React.FC<DynamicFormProps> = ({
  schema,
  onSubmit,
  onCancel,
  isSubmitting = false
}) => {
  const [formState, setFormState] = useState<FormState>({
    values: {},
    errors: {},
    touched: {},
    isSubmitting: false,
    isValid: true
  });

  // 验证单个字段
  const validateField = useCallback((field: FormField, value: FormFieldValue): string | undefined => {
    const validation = field.validation;
    if (!validation) return undefined;

    if (validation.required) {
      if (value === null || value === undefined || value === '') {
        return validation.customMessage || `${field.label}是必填项`;
      }
      if (Array.isArray(value) && value.length === 0) {
        return validation.customMessage || `请至少选择一个${field.label}`;
      }
    }

    if (typeof value === 'string') {
      if (validation.minLength && value.length < validation.minLength) {
        return `${field.label}至少需要${validation.minLength}个字符`;
      }
      if (validation.maxLength && value.length > validation.maxLength) {
        return `${field.label}不能超过${validation.maxLength}个字符`;
      }
      if (validation.pattern) {
        const regex = new RegExp(validation.pattern);
        if (!regex.test(value)) {
          return validation.customMessage || `${field.label}格式不正确`;
        }
      }
    }

    if (typeof value === 'number') {
      if (validation.min !== undefined && value < validation.min) {
        return `${field.label}不能小于${validation.min}`;
      }
      if (validation.max !== undefined && value > validation.max) {
        return `${field.label}不能大于${validation.max}`;
      }
    }

    return undefined;
  }, []);

  // 获取所有字段
  const allFields = useMemo(() => {
    return schema.sections.flatMap((section) => section.fields);
  }, [schema]);

  // 检查字段是否应该显示（条件逻辑）
  const shouldShowField = useCallback((field: FormField): boolean => {
    if (!field.condition) return true;

    const { field: condField, operator, value: condValue } = field.condition;
    const fieldValue = formState.values[condField];

    switch (operator) {
      case 'equals':
        return fieldValue === condValue;
      case 'not_equals':
        return fieldValue !== condValue;
      case 'contains':
        return Array.isArray(fieldValue) && fieldValue.includes(condValue as string);
      case 'not_contains':
        return !Array.isArray(fieldValue) || !fieldValue.includes(condValue as string);
      case 'in':
        return Array.isArray(condValue) && condValue.includes(fieldValue as string);
      case 'not_in':
        return !Array.isArray(condValue) || !condValue.includes(fieldValue as string);
      default:
        return true;
    }
  }, [formState.values]);

  // 处理值变化
  const handleChange = useCallback((fieldId: string, value: FormFieldValue) => {
    const field = allFields.find((f) => f.id === fieldId);

    setFormState((prev) => {
      const newValues = { ...prev.values, [fieldId]: value };
      const newErrors = { ...prev.errors };

      // 验证字段
      if (field) {
        const error = validateField(field, value);
        if (error) {
          newErrors[fieldId] = error;
        } else {
          delete newErrors[fieldId];
        }
      }

      return {
        ...prev,
        values: newValues,
        errors: newErrors,
        isValid: Object.keys(newErrors).length === 0
      };
    });
  }, [allFields, validateField]);

  // 处理失焦
  const handleBlur = useCallback((fieldId: string) => {
    setFormState((prev) => ({
      ...prev,
      touched: { ...prev.touched, [fieldId]: true }
    }));
  }, []);

  // 验证所有字段
  const validateAll = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    const newTouched: Record<string, boolean> = {};

    for (const field of allFields) {
      if (!shouldShowField(field)) continue;

      newTouched[field.id] = true;
      const error = validateField(field, formState.values[field.id]);
      if (error) {
        newErrors[field.id] = error;
      }
    }

    setFormState((prev) => ({
      ...prev,
      errors: newErrors,
      touched: newTouched,
      isValid: Object.keys(newErrors).length === 0
    }));

    return Object.keys(newErrors).length === 0;
  }, [allFields, formState.values, shouldShowField, validateField]);

  // 处理提交
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    if (validateAll()) {
      onSubmit(formState.values);
    }
  }, [formState.values, onSubmit, validateAll]);

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* 表单头部 */}
      {(schema.title || schema.description) && (
        <div className="space-y-2">
          {schema.title && (
            <h2 className="text-xl font-semibold text-gray-900">{schema.title}</h2>
          )}
          {schema.description && (
            <p className="text-gray-600">{schema.description}</p>
          )}
        </div>
      )}

      {/* 表单分组 */}
      <div className="space-y-8">
        {schema.sections.map((section) => (
          <FormSectionComponent
            key={section.id}
            section={section}
            formState={formState}
            onChange={handleChange}
            onBlur={handleBlur}
            shouldShowField={shouldShowField}
          />
        ))}
      </div>

      {/* 提交按钮 */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-colors font-medium"
          >
            {schema.cancelLabel || '取消'}
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className={`
            px-6 py-2.5 rounded-xl font-medium transition-all duration-200
            ${isSubmitting
              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
              : 'bg-gray-900 text-white hover:bg-gray-800 shadow-sm hover:shadow'
            }
          `}
        >
          {isSubmitting ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              处理中...
            </span>
          ) : (
            schema.submitLabel || '继续'
          )}
        </button>
      </div>
    </form>
  );
};

export default DynamicForm;
