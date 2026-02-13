/**
 * Type Coercer - Convert values to correct types based on schema
 */

class TypeCoercer {
  /**
   * Coerce object values to match schema types
   * @param {object} obj - Parsed JSON object
   * @param {object} schema - JSON Schema (optional)
   * @returns {object} - { result: object, changes: array }
   */
  static coerce(obj, schema = null) {
    if (!schema) {
      // Without schema, do basic auto-coercion
      return this.autoCoerce(obj);
    }

    const changes = [];
    const result = this.coerceWithSchema(obj, schema, changes);
    
    return { result, changes };
  }

  /**
   * Auto-coerce without schema (best-effort)
   */
  static autoCoerce(obj) {
    const changes = [];
    const result = this.deepCoerce(obj, changes);
    return { result, changes };
  }

  /**
   * Deep coerce an object
   */
  static deepCoerce(value, changes, path = '') {
    if (value === null || value === undefined) {
      return value;
    }

    // Handle arrays
    if (Array.isArray(value)) {
      return value.map((item, idx) => 
        this.deepCoerce(item, changes, `${path}[${idx}]`)
      );
    }

    // Handle objects
    if (typeof value === 'object') {
      const result = {};
      for (const [key, val] of Object.entries(value)) {
        result[key] = this.deepCoerce(val, changes, `${path}.${key}`);
      }
      return result;
    }

    // Coerce primitives
    return this.coercePrimitive(value, changes, path);
  }

  /**
   * Coerce primitive values
   */
  static coercePrimitive(value, changes, path) {
    // String -> Number
    if (typeof value === 'string') {
      // Check if it's a number string
      if (/^-?\d+(\.\d+)?$/.test(value)) {
        changes.push(`${path}: "${value}" -> ${parseFloat(value)}`);
        return parseFloat(value);
      }

      // Check if it's a boolean string
      if (value.toLowerCase() === 'true') {
        changes.push(`${path}: "${value}" -> true`);
        return true;
      }
      if (value.toLowerCase() === 'false') {
        changes.push(`${path}: "${value}" -> false`);
        return false;
      }

      // Check for null string
      if (value.toLowerCase() === 'null') {
        changes.push(`${path}: "${value}" -> null`);
        return null;
      }
    }

    return value;
  }

  /**
   * Coerce based on JSON Schema
   */
  static coerceWithSchema(obj, schema, changes, path = '') {
    if (!schema) return obj;

    const schemaType = schema.type;

    // Handle different schema types
    switch (schemaType) {
      case 'object':
        return this.coerceObject(obj, schema, changes, path);
      
      case 'array':
        return this.coerceArray(obj, schema, changes, path);
      
      case 'string':
        return this.coerceToString(obj, changes, path);
      
      case 'number':
      case 'integer':
        return this.coerceToNumber(obj, changes, path);
      
      case 'boolean':
        return this.coerceToBoolean(obj, changes, path);
      
      default:
        return obj;
    }
  }

  /**
   * Coerce to object type
   */
  static coerceObject(obj, schema, changes, path) {
    if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) {
      changes.push(`${path}: Not an object, using empty object`);
      obj = {};
    }

    const result = { ...obj };
    const properties = schema.properties || {};

    // Coerce each property according to schema
    for (const [key, propSchema] of Object.entries(properties)) {
      const propPath = path ? `${path}.${key}` : key;
      
      if (key in result) {
        result[key] = this.coerceWithSchema(result[key], propSchema, changes, propPath);
      } else if (schema.required && schema.required.includes(key)) {
        // Add missing required property with default
        const defaultValue = this.getDefaultValue(propSchema);
        result[key] = defaultValue;
        changes.push(`${propPath}: Added missing required property with default`);
      }
    }

    return result;
  }

  /**
   * Coerce to array type
   */
  static coerceArray(obj, schema, changes, path) {
    // If single value, wrap in array
    if (!Array.isArray(obj)) {
      changes.push(`${path}: Wrapped single value in array`);
      obj = [obj];
    }

    const itemSchema = schema.items;
    if (!itemSchema) return obj;

    // Coerce each item
    return obj.map((item, idx) => 
      this.coerceWithSchema(item, itemSchema, changes, `${path}[${idx}]`)
    );
  }

  /**
   * Coerce to string
   */
  static coerceToString(value, changes, path) {
    if (typeof value !== 'string') {
      changes.push(`${path}: ${typeof value} -> string`);
      return String(value);
    }
    return value;
  }

  /**
   * Coerce to number
   */
  static coerceToNumber(value, changes, path) {
    if (typeof value === 'number') return value;
    
    if (typeof value === 'string') {
      // Remove trailing comma if present (from added missing commas)
      const cleaned = value.replace(/,\s*$/, '');
      const num = parseFloat(cleaned);
      if (!isNaN(num)) {
        changes.push(`${path}: "${value}" -> ${num}`);
        return num;
      }
    }
    
    changes.push(`${path}: Could not coerce to number, using 0`);
    return 0;
  }

  /**
   * Coerce to boolean
   */
  static coerceToBoolean(value, changes, path) {
    if (typeof value === 'boolean') return value;
    
    if (typeof value === 'string') {
      const lower = value.toLowerCase();
      if (lower === 'true' || lower === 'yes' || lower === '1') {
        changes.push(`${path}: "${value}" -> true`);
        return true;
      }
      if (lower === 'false' || lower === 'no' || lower === '0') {
        changes.push(`${path}: "${value}" -> false`);
        return false;
      }
    }
    
    if (typeof value === 'number') {
      changes.push(`${path}: ${value} -> ${value !== 0}`);
      return value !== 0;
    }
    
    return Boolean(value);
  }

  /**
   * Get default value for schema type
   */
  static getDefaultValue(schema) {
    if (schema.default !== undefined) {
      return schema.default;
    }

    switch (schema.type) {
      case 'string': return '';
      case 'number': return 0;
      case 'integer': return 0;
      case 'boolean': return false;
      case 'array': return [];
      case 'object': return {};
      default: return null;
    }
  }
}

module.exports = TypeCoercer;
