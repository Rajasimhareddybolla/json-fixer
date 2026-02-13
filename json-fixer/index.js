/**
 * JSON Fixer - Entry point
 * Fixes broken JSON responses from LLMs
 */

const JSONFixer = require('./src/json_fixer');
const Preprocessor = require('./src/preprocessor');
const SyntaxFixer = require('./src/syntax_fixer');
const TypeCoercer = require('./src/type_coercer');

module.exports = {
  JSONFixer,
  Preprocessor,
  SyntaxFixer,
  TypeCoercer,
  
  // Convenience exports
  fix: JSONFixer.fix.bind(JSONFixer),
  quickFix: JSONFixer.quickFix.bind(JSONFixer),
  isValid: JSONFixer.isValid.bind(JSONFixer),
  extract: JSONFixer.extract.bind(JSONFixer),
};
