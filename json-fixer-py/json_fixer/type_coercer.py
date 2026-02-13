"""
Type Coercer - Convert values to correct types based on schema
"""

import copy


class TypeCoercer:
    """Coerce object values to match schema types"""
    
    @staticmethod
    def coerce(obj, schema=None):
        """
        Coerce object values to match schema types
        
        Args:
            obj: Parsed JSON object
            schema (dict): JSON Schema (optional)
            
        Returns:
            dict: {'result': object, 'changes': list}
        """
        if schema is None:
            # Without schema, do basic auto-coercion
            return TypeCoercer.auto_coerce(obj)
        
        changes = []
        result = TypeCoercer.coerce_with_schema(obj, schema, changes)
        
        return {'result': result, 'changes': changes}
    
    @staticmethod
    def auto_coerce(obj):
        """Auto-coerce without schema (best-effort)"""
        changes = []
        result = TypeCoercer.deep_coerce(obj, changes)
        return {'result': result, 'changes': changes}
    
    @staticmethod
    def deep_coerce(value, changes, path=''):
        """Deep coerce an object"""
        if value is None:
            return value
        
        # Handle arrays
        if isinstance(value, list):
            return [
                TypeCoercer.deep_coerce(item, changes, f"{path}[{idx}]")
                for idx, item in enumerate(value)
            ]
        
        # Handle objects
        if isinstance(value, dict):
            result = {}
            for key, val in value.items():
                result[key] = TypeCoercer.deep_coerce(val, changes, f"{path}.{key}")
            return result
        
        # Coerce primitives
        return TypeCoercer.coerce_primitive(value, changes, path)
    
    @staticmethod
    def coerce_primitive(value, changes, path):
        """Coerce primitive values"""
        # String -> Number
        if isinstance(value, str):
            # Check if it's a number string
            import re
            if re.match(r'^-?\d+(\.\d+)?$', value):
                num_val = float(value) if '.' in value else int(value)
                changes.append(f'{path}: "{value}" -> {num_val}')
                return num_val
            
            # Check if it's a boolean string
            if value.lower() == 'true':
                changes.append(f'{path}: "{value}" -> True')
                return True
            if value.lower() == 'false':
                changes.append(f'{path}: "{value}" -> False')
                return False
            
            # Check for null string
            if value.lower() == 'null':
                changes.append(f'{path}: "{value}" -> None')
                return None
        
        return value
    
    @staticmethod
    def coerce_with_schema(obj, schema, changes, path=''):
        """Coerce based on JSON Schema"""
        if not schema:
            return obj
        
        schema_type = schema.get('type')
        
        # Handle different schema types
        if schema_type == 'object':
            return TypeCoercer.coerce_object(obj, schema, changes, path)
        elif schema_type == 'array':
            return TypeCoercer.coerce_array(obj, schema, changes, path)
        elif schema_type == 'string':
            return TypeCoercer.coerce_to_string(obj, changes, path)
        elif schema_type in ('number', 'integer'):
            return TypeCoercer.coerce_to_number(obj, changes, path)
        elif schema_type == 'boolean':
            return TypeCoercer.coerce_to_boolean(obj, changes, path)
        else:
            return obj
    
    @staticmethod
    def coerce_object(obj, schema, changes, path):
        """Coerce to object type"""
        if not isinstance(obj, dict):
            changes.append(f'{path}: Not an object, using empty dict')
            obj = {}
        
        result = copy.deepcopy(obj)
        properties = schema.get('properties', {})
        
        # Coerce each property according to schema
        for key, prop_schema in properties.items():
            prop_path = f"{path}.{key}" if path else key
            
            if key in result:
                result[key] = TypeCoercer.coerce_with_schema(
                    result[key], prop_schema, changes, prop_path
                )
            elif schema.get('required') and key in schema['required']:
                # Add missing required property with default
                default_value = TypeCoercer.get_default_value(prop_schema)
                result[key] = default_value
                changes.append(f'{prop_path}: Added missing required property with default')
        
        return result
    
    @staticmethod
    def coerce_array(obj, schema, changes, path):
        """Coerce to array type"""
        # If single value, wrap in array
        if not isinstance(obj, list):
            changes.append(f'{path}: Wrapped single value in array')
            obj = [obj]
        
        item_schema = schema.get('items')
        if not item_schema:
            return obj
        
        # Coerce each item
        return [
            TypeCoercer.coerce_with_schema(item, item_schema, changes, f"{path}[{idx}]")
            for idx, item in enumerate(obj)
        ]
    
    @staticmethod
    def coerce_to_string(value, changes, path):
        """Coerce to string"""
        if not isinstance(value, str):
            changes.append(f'{path}: {type(value).__name__} -> str')
            return str(value)
        return value
    
    @staticmethod
    def coerce_to_number(value, changes, path):
        """Coerce to number"""
        if isinstance(value, (int, float)):
            return value
        
        if isinstance(value, str):
            # Remove trailing comma if present (from added missing commas)
            cleaned = value.rstrip(',')
            try:
                num_val = float(cleaned) if '.' in cleaned else int(cleaned)
                changes.append(f'{path}: "{value}" -> {num_val}')
                return num_val
            except ValueError:
                pass
        
        changes.append(f'{path}: Could not coerce to number, using 0')
        return 0
    
    @staticmethod
    def coerce_to_boolean(value, changes, path):
        """Coerce to boolean"""
        if isinstance(value, bool):
            return value
        
        if isinstance(value, str):
            lower = value.lower()
            if lower in ('true', 'yes', '1'):
                changes.append(f'{path}: "{value}" -> True')
                return True
            if lower in ('false', 'no', '0'):
                changes.append(f'{path}: "{value}" -> False')
                return False
        
        if isinstance(value, (int, float)):
            changes.append(f'{path}: {value} -> {value != 0}')
            return value != 0
        
        return bool(value)
    
    @staticmethod
    def get_default_value(schema):
        """Get default value for schema type"""
        if 'default' in schema:
            return schema['default']
        
        schema_type = schema.get('type')
        defaults = {
            'string': '',
            'number': 0,
            'integer': 0,
            'boolean': False,
            'array': [],
            'object': {}
        }
        
        return defaults.get(schema_type)
