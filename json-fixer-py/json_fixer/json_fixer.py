"""
JSON Fixer - Main orchestrator
Fixes broken JSON from LLM responses
"""

import json
import copy
from .preprocessor import Preprocessor
from .syntax_fixer import SyntaxFixer
from .type_coercer import TypeCoercer


class JSONFixer:
    """Fix broken JSON with full pipeline"""
    
    @staticmethod
    def fix(input_text, **options):
        """
        Fix broken JSON with full pipeline
        
        Args:
            input_text (str): Raw LLM output
            **options: Configuration options
                - auto_close (bool): Auto-close brackets [default: True]
                - remove_trailing (bool): Remove trailing commas [default: True]
                - coerce_types (bool): Auto type conversion [default: True]
                - schema (dict): JSON Schema for validation [default: None]
                - defaults (dict): Default values for missing keys [default: {}]
                - strip_text (bool): Remove non-JSON text [default: True]
                - return_metadata (bool): Include fix changelog [default: True]
                - strict (bool): Strict mode [default: False]
        
        Returns:
            dict: {
                'success': bool,
                'data': object or None,
                'original': str,
                'fixed': str,
                'metadata': dict (if return_metadata=True)
            }
        """
        config = {
            'auto_close': True,
            'remove_trailing': True,
            'coerce_types': True,
            'schema': None,
            'defaults': {},
            'strip_text': True,
            'return_metadata': True,
            'strict': False,
            **options
        }
        
        metadata = {
            'changes': [],
            'errors': [],
            'confidence': 'high'
        }
        
        try:
            # Step 1: Preprocess
            cleaned = input_text
            if config['strip_text']:
                cleaned = Preprocessor.clean(input_text)
                if cleaned != input_text:
                    metadata['changes'].append('Preprocessed: removed markdown/text')
            
            # Step 2: Syntax fixing
            syntax_result = SyntaxFixer.fix(cleaned)
            fixed = syntax_result['fixed']
            metadata['changes'].extend(syntax_result['changes'])
            
            # Step 3: Try to parse
            parsed = None
            try:
                parsed = json.loads(fixed)
            except json.JSONDecodeError as parse_error:
                # Try one more thing - complete truncated strings
                string_complete = SyntaxFixer.complete_truncated_strings(fixed)
                if string_complete['changed']:
                    fixed = string_complete['result']
                    metadata['changes'].append('Completed truncated string')
                    
                    try:
                        parsed = json.loads(fixed)
                    except json.JSONDecodeError as e:
                        # Still failed
                        metadata['errors'].append(f'Parse failed: {str(e)}')
                        metadata['confidence'] = 'low'
                        
                        return {
                            'success': False,
                            'data': None,
                            'original': input_text,
                            'fixed': fixed,
                            'metadata': metadata if config['return_metadata'] else None
                        }
                else:
                    metadata['errors'].append(f'Parse failed: {str(parse_error)}')
                    metadata['confidence'] = 'low'
                    
                    return {
                        'success': False,
                        'data': None,
                        'original': input_text,
                        'fixed': fixed,
                        'metadata': metadata if config['return_metadata'] else None
                    }
            
            # Step 4: Type coercion (if enabled)
            if config['coerce_types']:
                coerce_result = TypeCoercer.coerce(parsed, config['schema'])
                parsed = coerce_result['result']
                metadata['changes'].extend(coerce_result['changes'])
            
            # Step 5: Add defaults for missing keys
            if config['defaults']:
                parsed = JSONFixer.apply_defaults(parsed, config['defaults'], metadata)
            
            # Success!
            return {
                'success': True,
                'data': parsed,
                'original': input_text,
                'fixed': fixed,
                'metadata': metadata if config['return_metadata'] else None
            }
        
        except Exception as error:
            metadata['errors'].append(f'Unexpected error: {str(error)}')
            metadata['confidence'] = 'low'
            
            return {
                'success': False,
                'data': None,
                'original': input_text,
                'error': str(error),
                'metadata': metadata if config['return_metadata'] else None
            }
    
    @staticmethod
    def apply_defaults(obj, defaults, metadata):
        """Apply default values for missing keys"""
        result = copy.deepcopy(obj)
        
        for key, default_value in defaults.items():
            if key not in result:
                result[key] = default_value
                metadata['changes'].append(f"Added missing key '{key}' with default value")
        
        return result
    
    @staticmethod
    def quick_fix(input_text):
        """Quick fix - just try to parse and fix syntax, no schema"""
        return JSONFixer.fix(
            input_text,
            coerce_types=False,
            return_metadata=False
        )
    
    @staticmethod
    def is_valid(input_text):
        """Validate if string is valid JSON"""
        try:
            json.loads(input_text)
            return True
        except (json.JSONDecodeError, TypeError):
            return False
    
    @staticmethod
    def extract(input_text):
        """Extract and fix JSON from mixed content"""
        extracted = Preprocessor.extract_json(input_text)
        return JSONFixer.fix(extracted)
