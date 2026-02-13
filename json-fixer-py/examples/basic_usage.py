"""
Basic usage examples for JSON Fixer
"""

from json_fixer import fix, quick_fix, extract
import json


def print_result(title, result):
    """Helper to print results"""
    print(f"\n=== {title} ===")
    print(f"Success: {result['success']}")
    if result['data']:
        print(f"Data: {json.dumps(result['data'], indent=2)}")
    if result.get('metadata'):
        print(f"Changes: {result['metadata']['changes']}")
    print()


# Example 1: Broken JSON with trailing comma
example1 = """{
  "name": "Raja",
  "age": 21,
  "skills": ["JavaScript", "Python",],
}"""

result1 = fix(example1)
print_result("Example 1: Trailing Commas", result1)

# Example 2: JSON wrapped in markdown
example2 = """Here's the JSON response:
```json
{
  "status": "success",
  "count": "42"
}
```"""

result2 = fix(example2, coerce_types=True)
print_result("Example 2: Markdown Wrapped", result2)

# Example 3: Truncated JSON (missing closing brackets)
example3 = """{
  "user": {
    "name": "Raja",
    "projects": [
      {"name": "json-fixer", "status": "active" """

result3 = fix(example3)
print_result("Example 3: Truncated JSON", result3)

# Example 4: Missing keys with defaults
example4 = """{
  "name": "Raja"
}"""

result4 = fix(example4, defaults={
    'age': 0,
    'email': 'unknown@example.com',
    'active': True
})
print_result("Example 4: Missing Keys with Defaults", result4)

# Example 5: Schema-based type coercion
example5 = """{
  "id": "123",
  "active": "true",
  "count": "5",
  "tags": "javascript"
}"""

schema = {
    'type': 'object',
    'properties': {
        'id': {'type': 'number'},
        'active': {'type': 'boolean'},
        'count': {'type': 'integer'},
        'tags': {'type': 'array', 'items': {'type': 'string'}}
    }
}

result5 = fix(example5, schema=schema)
print_result("Example 5: Schema-Based Coercion", result5)

# Example 6: Extract JSON from mixed content
example6 = """The API returned this data:
{
  "message": "Hello World",
  "timestamp": 1234567890
}
Hope this helps!"""

result6 = extract(example6)
print_result("Example 6: Extract from Mixed Content", result6)

# Example 7: Quick fix (minimal metadata)
example7 = """{"name": "test", "value": 123,}"""

result7 = quick_fix(example7)
print_result("Example 7: Quick Fix", result7)

print("\n✅ All examples completed!")
