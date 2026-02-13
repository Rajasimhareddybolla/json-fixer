/**
 * JSON Fixer - Main orchestrator
 * Fixes broken JSON from LLM responses
 */

const Preprocessor = require('./preprocessor');
const SyntaxFixer = require('./syntax_fixer');
const TypeCoercer = require('./type_coercer');

class JSONFixer {
  /**
   * Fix broken JSON with full pipeline
   * @param {string} input - Raw LLM output
   * @param {object} options - Configuration
   * @returns {object} - { success, data, original, metadata }
   */
  static fix(input, options = {}) {
    const config = {
      autoClose: true,
      removeTrailing: true,
      coerceTypes: true,
      schema: null,
      defaults: {},
      stripText: true,
      returnMetadata: true,
      strict: false,
      ...options
    };

    const metadata = {
      changes: [],
      errors: [],
      confidence: 'high'
    };

    try {
      // Step 1: Preprocess
      let cleaned = input;
      if (config.stripText) {
        cleaned = Preprocessor.clean(input);
        if (cleaned !== input) {
          metadata.changes.push('Preprocessed: removed markdown/text');
        }
      }

      // Step 2: Syntax fixing
      const syntaxResult = SyntaxFixer.fix(cleaned);
      let fixed = syntaxResult.fixed;
      metadata.changes.push(...syntaxResult.changes);

      // Step 3: Try to parse
      let parsed;
      try {
        parsed = JSON.parse(fixed);
      } catch (parseError) {
        // Try one more thing - complete truncated strings
        const stringComplete = SyntaxFixer.completeTruncatedStrings(fixed);
        if (stringComplete.changed) {
          fixed = stringComplete.result;
          metadata.changes.push('Completed truncated string');
          
          try {
            parsed = JSON.parse(fixed);
          } catch (e) {
            // Still failed
            metadata.errors.push(`Parse failed: ${e.message}`);
            metadata.confidence = 'low';
            
            return {
              success: false,
              data: null,
              original: input,
              fixed: fixed,
              metadata: config.returnMetadata ? metadata : undefined
            };
          }
        } else {
          metadata.errors.push(`Parse failed: ${parseError.message}`);
          metadata.confidence = 'low';
          
          return {
            success: false,
            data: null,
            original: input,
            fixed: fixed,
            metadata: config.returnMetadata ? metadata : undefined
          };
        }
      }

      // Step 4: Type coercion (if enabled)
      if (config.coerceTypes) {
        const coerceResult = TypeCoercer.coerce(parsed, config.schema);
        parsed = coerceResult.result;
        metadata.changes.push(...coerceResult.changes);
      }

      // Step 5: Add defaults for missing keys
      if (config.defaults && Object.keys(config.defaults).length > 0) {
        parsed = this.applyDefaults(parsed, config.defaults, metadata);
      }

      // Success!
      return {
        success: true,
        data: parsed,
        original: input,
        fixed: fixed,
        metadata: config.returnMetadata ? metadata : undefined
      };

    } catch (error) {
      metadata.errors.push(`Unexpected error: ${error.message}`);
      metadata.confidence = 'low';
      
      return {
        success: false,
        data: null,
        original: input,
        error: error.message,
        metadata: config.returnMetadata ? metadata : undefined
      };
    }
  }

  /**
   * Apply default values for missing keys
   */
  static applyDefaults(obj, defaults, metadata) {
    const result = { ...obj };
    
    for (const [key, defaultValue] of Object.entries(defaults)) {
      if (!(key in result)) {
        result[key] = defaultValue;
        metadata.changes.push(`Added missing key '${key}' with default value`);
      }
    }
    
    return result;
  }

  /**
   * Quick fix - just try to parse and fix syntax, no schema
   */
  static quickFix(input) {
    return this.fix(input, {
      coerceTypes: false,
      returnMetadata: false
    });
  }

  /**
   * Validate if string is valid JSON
   */
  static isValid(input) {
    try {
      JSON.parse(input);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Extract and fix JSON from mixed content
   */
  static extract(input) {
    const extracted = Preprocessor.extractJSON(input);
    return this.fix(extracted);
  }
}

module.exports = JSONFixer;
