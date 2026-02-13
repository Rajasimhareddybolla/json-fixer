# JSON Fixer 🔧

Fix broken JSON responses from LLMs (OpenAI, Gemini, etc.) deterministically.

## Features

✅ **Preprocessor** - Strip markdown fences, explanatory text  
✅ **Syntax Fixer** - Balance brackets, fix commas, escape strings  
✅ **Type Coercer** - Convert types based on schema  
✅ **Default Values** - Add missing keys automatically  
✅ **Metadata** - Get detailed changelog of all fixes  

## Installation

```bash
npm install
```

## Quick Start

```javascript
const { fix } = require('./index');

// Broken JSON from LLM
const broken = `{
  "name": "Raja",
  "age": "21",
  "skills": ["coding", "debugging",],
}`;

const result = fix(broken);

console.log(result.success); // true
console.log(result.data);    // { name: "Raja", age: "21", skills: [...] }
console.log(result.metadata.changes); // ["Removed trailing commas", ...]
```

## API

### `fix(input, options)`

Main function - fixes JSON with full pipeline.

**Parameters:**
- `input` (string) - Raw LLM output
- `options` (object) - Configuration
  - `autoClose` (boolean) - Auto-close brackets [default: true]
  - `removeTrailing` (boolean) - Remove trailing commas [default: true]
  - `coerceTypes` (boolean) - Auto type conversion [default: true]
  - `schema` (object) - JSON Schema for validation [default: null]
  - `defaults` (object) - Default values for missing keys [default: {}]
  - `stripText` (boolean) - Remove non-JSON text [default: true]
  - `returnMetadata` (boolean) - Include fix changelog [default: true]

**Returns:**
```javascript
{
  success: boolean,
  data: object | null,
  original: string,
  fixed: string,
  metadata: {
    changes: string[],
    errors: string[],
    confidence: 'high' | 'medium' | 'low'
  }
}
```

### `quickFix(input)`

Minimal fix without type coercion or metadata.

### `extract(input)`

Extract and fix JSON from mixed content.

### `isValid(input)`

Check if string is valid JSON.

## Examples

See `examples/basic_usage.js` for detailed examples.

```bash
node examples/basic_usage.js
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

```javascript
const schema = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    active: { type: 'boolean' },
    tags: { type: 'array', items: { type: 'string' } }
  },
  required: ['id']
};

const result = fix(brokenJSON, { schema });
```

## Architecture

```
Input (broken JSON)
  ↓
Preprocessor (clean text)
  ↓
Syntax Fixer (balance brackets, fix commas)
  ↓
JSON.parse() attempt
  ↓
Type Coercer (match schema types)
  ↓
Apply Defaults (missing keys)
  ↓
Output (fixed JSON + metadata)
```

## License

MIT

---

Built with 💜 by Raja
