/**
 * 动态表单类型定义
 * 用于意图识别后生成动态表单
 */

// ============= 表单字段类型 =============
export type FormFieldType =
  | 'text'         // 单行文本
  | 'textarea'     // 多行文本
  | 'richtext'     // 富文本编辑器
  | 'number'       // 数字输入
  | 'select'       // 单选下拉
  | 'radio'        // 单选按钮组
  | 'checkbox'     // 多选复选框组
  | 'multiselect'  // 多选下拉
  | 'slider'       // 滑块
  | 'tags'         // 标签输入
  | 'divider'      // 分割线（非输入字段）
  | 'heading';     // 标题（非输入字段）

// ============= 表单选项 =============
export interface FormOption {
  value: string;
  label: string;
  description?: string;    // 选项描述
  icon?: string;           // 选项图标
  recommended?: boolean;   // 是否推荐
  disabled?: boolean;      // 是否禁用
}

// ============= 表单验证规则 =============
export interface FormValidation {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;        // 正则表达式
  customMessage?: string;  // 自定义错误消息
}

// ============= 条件显示逻辑 =============
export interface FieldCondition {
  field: string;           // 依赖的字段ID
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater' | 'less' | 'in' | 'not_in';
  value: string | number | string[];
}

// ============= 表单字段定义 =============
export interface FormField {
  id: string;                      // 字段唯一标识
  type: FormFieldType;             // 字段类型
  label: string;                   // 字段标签
  placeholder?: string;            // 占位符文本
  description?: string;            // 字段描述/帮助文本
  defaultValue?: string | number | string[];  // 默认值
  options?: FormOption[];          // 选项（用于 select/radio/checkbox/multiselect）
  validation?: FormValidation;     // 验证规则
  condition?: FieldCondition;      // 条件显示

  // UI 相关
  width?: 'full' | 'half' | 'third';  // 字段宽度
  rows?: number;                       // textarea 行数

  // 标签输入相关
  tagSuggestions?: string[];       // 预设标签建议
  maxTags?: number;                // 最大标签数

  // 滑块相关
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  sliderMarks?: { value: number; label: string }[];
}

// ============= 表单分组 =============
export interface FormSection {
  id: string;
  title?: string;
  description?: string;
  fields: FormField[];
  collapsible?: boolean;           // 是否可折叠
  defaultCollapsed?: boolean;      // 默认是否折叠
}

// ============= 动态表单 Schema =============
export interface DynamicFormSchema {
  id: string;
  title: string;                   // 表单标题
  description?: string;            // 表单描述
  sections: FormSection[];         // 表单分组
  submitLabel?: string;            // 提交按钮文本
  cancelLabel?: string;            // 取消按钮文本

  // 元数据
  metadata?: {
    intent: string;                // 识别到的用户意图
    confidence: number;            // 意图识别置信度
    missingFields: string[];       // AI 识别出的缺失信息
    nextStage?: string;            // 表单提交后的下一步
  };
}

// ============= 表单提交数据 =============
export interface FormSubmitData {
  formId: string;
  values: Record<string, string | number | string[]>;
  timestamp: number;
}

// ============= 意图识别请求 =============
export interface IntentRecognitionRequest {
  userInput: string;
  context?: {
    sessionId?: string;
    previousMessages?: Array<{ role: string; content: string }>;
  };
}

// ============= 意图识别响应 =============
export interface IntentRecognitionResponse {
  success: boolean;
  intent?: {
    type: 'new_project' | 'continue_project' | 'question' | 'clarification' | 'unknown';
    confidence: number;
    description: string;
  };
  // 如果需要补充信息，返回表单
  form?: DynamicFormSchema;
  // 如果信息充足，返回下一步提示
  nextAction?: {
    type: 'start_analysis' | 'ask_clarification' | 'show_form';
    message: string;
  };
  // 错误信息
  error?: string;
}

// ============= 表单字段值类型 =============
export type FormFieldValue = string | number | boolean | string[] | null;

// ============= 表单状态 =============
export interface FormState {
  values: Record<string, FormFieldValue>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  isSubmitting: boolean;
  isValid: boolean;
}
