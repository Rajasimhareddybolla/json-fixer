"""
JSON Fixer - Fix broken JSON responses from LLMs
"""

from .json_fixer import JSONFixer
from .preprocessor import Preprocessor
from .syntax_fixer import SyntaxFixer
from .type_coercer import TypeCoercer

__version__ = '1.0.0'
__all__ = [
    'JSONFixer',
    'Preprocessor',
    'SyntaxFixer',
    'TypeCoercer',
    'fix',
    'quick_fix',
    'is_valid',
    'extract',
]

# Convenience exports
fix = JSONFixer.fix
quick_fix = JSONFixer.quick_fix
is_valid = JSONFixer.is_valid
extract = JSONFixer.extract
