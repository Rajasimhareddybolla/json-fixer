# JSON Fixer 🔧 (Python)

Fix broken JSON responses from LLMs (OpenAI, Gemini, etc.) deterministically.

## Features

✅ **Preprocessor** - Strip markdown fences, explanatory text  
✅ **Syntax Fixer** - Balance brackets, fix commas, escape strings  
✅ **Type Coercer** - Convert types based on schema  
✅ **Default Values** - Add missing keys automatically  
✅ **Metadata** - Get detailed changelog of all fixes  

## Installation

```bash
pip install -e .
```

Or just use directly (no dependencies):

```bash
python examples/basic_usage.py
```

## Quick Start

```python
from json_fixer import fix

# Broken JSON from LLM
broken = """{
  "name": "Raja",
  "age": "21",
  "skills": ["coding", "debugging",],
}"""

result = fix(broken)

print(result['success'])  # True
print(result['data'])     # {'name': 'Raja', 'age': '21', 'skills': [...]}
print(result['metadata']['changes'])  # ['Removed trailing commas', ...]
```

## API

### `fix(input_text, **options)`

Main function - fixes JSON with full pipeline.

**Parameters:**
- `input_text` (str) - Raw LLM output
- `**options` - Configuration kwargs:
  - `auto_close` (bool) - Auto-close brackets [default: True]
  - `remove_trailing` (bool) - Remove trailing commas [default: True]
  - `coerce_types` (bool) - Auto type conversion [default: True]
  - `schema` (dict) - JSON Schema for validation [default: None]
  - `defaults` (dict) - Default values for missing keys [default: {}]
  - `strip_text` (bool) - Remove non-JSON text [default: True]
  - `return_metadata` (bool) - Include fix changelog [default: True]

**Returns:**
```python
{
    'success': bool,
    'data': dict | list | None,
    'original': str,
    'fixed': str,
    'metadata': {
        'changes': list,
        'errors': list,
        'confidence': 'high' | 'medium' | 'low'
    }
}
```

### `quick_fix(input_text)`

Minimal fix without type coercion or metadata.

### `extract(input_text)`

Extract and fix JSON from mixed content.

### `is_valid(input_text)`

Check if string is valid JSON.

## Examples

See `examples/basic_usage.py` for detailed examples.

```bash
python examples/basic_usage.py
```

## What Can It Fix?

| Issue | Fixed? |
|-------|--------|
| Markdown fences (```json) | ✅ |
| Trailing commas | ✅ |
| Missing closing brackets | ✅ |
| Missing commas | ✅ |
| Invalid string escapes | ✅ |
| Type coercion (with schema) | ✅ |
| Missing keys (with defaults) | ✅ |
| Truncated strings | ✅ |
| Mixed text content | ✅ |

## Schema Example

```python
schema = {
    'type': 'object',
    'properties': {
        'id': {'type': 'number'},
        'active': {'type': 'boolean'},
        'tags': {'type': 'array', 'items': {'type': 'string'}}
    },
    'required': ['id']
}

result = fix(broken_json, schema=schema)
```

## Architecture

```
Input (broken JSON)
  ↓
Preprocessor (clean text)
  ↓
Syntax Fixer (balance brackets, fix commas)
  ↓
json.loads() attempt
  ↓
Type Coercer (match schema types)
  ↓
Apply Defaults (missing keys)
  ↓
Output (fixed JSON + metadata)
```

## No Dependencies

Pure Python 3 - uses only standard library (`json`, `re`, `copy`).

## License

MIT

---

Built with 💜 by Raja & Delulu
