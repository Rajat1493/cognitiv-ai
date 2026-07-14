// =============================================================================
// BhriguOne Expression Built-in Functions
// Each entry becomes a completion item in the expression editor.
// =============================================================================

export interface ExpressionFunction {
  name: string;
  signature: string;
  description: string;
}

export const EXPRESSION_FUNCTIONS: ExpressionFunction[] = [
  // Math
  { name: 'ABS', signature: 'ABS(value)', description: 'Absolute value of a number.' },
  { name: 'ROUND', signature: 'ROUND(value, decimals)', description: 'Round to N decimal places.' },
  { name: 'FLOOR', signature: 'FLOOR(value)', description: 'Round down to nearest integer.' },
  { name: 'CEIL', signature: 'CEIL(value)', description: 'Round up to nearest integer.' },
  { name: 'MIN', signature: 'MIN(a, b)', description: 'Return the smaller of two values.' },
  { name: 'MAX', signature: 'MAX(a, b)', description: 'Return the larger of two values.' },
  { name: 'SUM', signature: 'SUM(field)', description: 'Sum of all values in a repeating field.' },
  {
    name: 'AVG',
    signature: 'AVG(field)',
    description: 'Average of all values in a repeating field.',
  },
  {
    name: 'COUNT',
    signature: 'COUNT(field)',
    description: 'Count non-empty values in a repeating field.',
  },

  // Logic
  { name: 'IF', signature: 'IF(condition, then, else)', description: 'Conditional expression.' },
  { name: 'COALESCE', signature: 'COALESCE(a, b)', description: 'Return first non-null value.' },
  { name: 'ISNULL', signature: 'ISNULL(value)', description: 'True if value is null or empty.' },

  // String
  { name: 'CONCAT', signature: 'CONCAT(a, b)', description: 'Concatenate two strings.' },
  { name: 'LEN', signature: 'LEN(value)', description: 'Length of a string.' },
  { name: 'UPPER', signature: 'UPPER(value)', description: 'Convert string to upper case.' },
  { name: 'LOWER', signature: 'LOWER(value)', description: 'Convert string to lower case.' },
  {
    name: 'TRIM',
    signature: 'TRIM(value)',
    description: 'Remove leading and trailing whitespace.',
  },
  {
    name: 'CONTAINS',
    signature: 'CONTAINS(value, substring)',
    description: 'True if value contains substring.',
  },
  {
    name: 'STARTSWITH',
    signature: 'STARTSWITH(value, prefix)',
    description: 'True if value starts with prefix.',
  },

  // Date / time
  { name: 'NOW', signature: 'NOW()', description: 'Current date and time.' },
  { name: 'TODAY', signature: 'TODAY()', description: 'Current date (no time component).' },
  { name: 'DATE', signature: 'DATE(year, month, day)', description: 'Construct a date value.' },
  { name: 'DATEDIFF', signature: 'DATEDIFF(date1, date2)', description: 'Days between two dates.' },
  { name: 'DATEADD', signature: 'DATEADD(date, days)', description: 'Add N days to a date.' },

  // Execution context
  {
    name: 'CURRENT_USER',
    signature: 'CURRENT_USER()',
    description: 'Username of the executing operator.',
  },
  {
    name: 'CURRENT_ROLE',
    signature: 'CURRENT_ROLE()',
    description: 'Primary role of the executing operator.',
  },
  {
    name: 'BATCH_ID',
    signature: 'BATCH_ID()',
    description: 'Active batch identifier from execution context.',
  },
  {
    name: 'EQUIPMENT_ID',
    signature: 'EQUIPMENT_ID()',
    description: 'Active equipment identifier from execution context.',
  },
];
