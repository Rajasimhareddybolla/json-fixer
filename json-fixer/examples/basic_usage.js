/**
 * Basic usage examples
 */

const { fix, quickFix, extract } = require('../index');

// Example 1: Broken JSON with trailing comma
const example1 = `{
  "name": "Raja",
  "age": 21,
  "skills": ["JavaScript", "Python",],
}`;

console.log('=== Example 1: Trailing Commas ===');
const result1 = fix(example1);
console.log('Success:', result1.success);
console.log('Data:', result1.data);
console.log('Changes:', result1.metadata.changes);
console.log();

// Example 2: JSON wrapped in markdown
const example2 = `Here's the JSON response:
\`\`\`json
{
  "status": "success",
  "count": "42"
}
\`\`\``;

console.log('=== Example 2: Markdown Wrapped ===');
const result2 = fix(example2, {
  coerceTypes: true // Convert "42" -> 42
});
console.log('Success:', result2.success);
console.log('Data:', result2.data);
console.log('Changes:', result2.metadata.changes);
console.log();

// Example 3: Truncated JSON (missing closing brackets)
const example3 = `{
  "user": {
    "name": "Raja",
    "projects": [
      {"name": "json-fixer", "status": "active"`;

console.log('=== Example 3: Truncated JSON ===');
const result3 = fix(example3);
console.log('Success:', result3.success);
console.log('Data:', JSON.stringify(result3.data, null, 2));
console.log('Changes:', result3.metadata.changes);
console.log();

// Example 4: Missing keys with defaults
const example4 = `{
  "name": "Raja"
}`;

console.log('=== Example 4: Missing Keys with Defaults ===');
const result4 = fix(example4, {
  defaults: {
    age: 0,
    email: 'unknown@example.com',
    active: true
  }
});
console.log('Success:', result4.success);
console.log('Data:', result4.data);
console.log('Changes:', result4.metadata.changes);
console.log();

// Example 5: Schema-based type coercion
const example5 = `{
  "id": "123",
  "active": "true",
  "count": "5",
  "tags": "javascript"
}`;

const schema = {
  type: 'object',
  properties: {
    id: { type: 'number' },
    active: { type: 'boolean' },
    count: { type: 'integer' },
    tags: { type: 'array', items: { type: 'string' } }
  }
};

console.log('=== Example 5: Schema-Based Coercion ===');
const result5 = fix(example5, { schema });
console.log('Success:', result5.success);
console.log('Data:', result5.data);
console.log('Changes:', result5.metadata.changes);
console.log();

// Example 6: Extract JSON from mixed content
const example6 = `The API returned this data:
{
  "message": "Hello World",
  "timestamp": 1234567890
}
Hope this helps!`;

console.log('=== Example 6: Extract from Mixed Content ===');
const result6 = extract(example6);
console.log('Success:', result6.success);
console.log('Data:', result6.data);
console.log();

// Example 7: Quick fix (minimal metadata)
const example7 = `{"name": "test", "value": 123,}`;

console.log('=== Example 7: Quick Fix ===');
const result7 = quickFix(example7);
console.log('Success:', result7.success);
console.log('Data:', result7.data);
