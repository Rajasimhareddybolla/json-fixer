"""
Syntax Fixer - Handle structural JSON errors
"""

import re


class SyntaxFixer:
    """Fix common syntax issues"""
    
    @staticmethod
    def fix(json_str):
        """
        Fix common syntax issues
        
        Args:
            json_str (str): Preprocessed JSON string
            
        Returns:
            dict: {'fixed': str, 'changes': list}
        """
        changes = []
        fixed = json_str
        
        # Fix trailing commas
        trailing_result = SyntaxFixer.remove_trailing_commas(fixed)
        if trailing_result['changed']:
            fixed = trailing_result['result']
            changes.append('Removed trailing commas')
        
        # Fix missing commas
        missing_result = SyntaxFixer.add_missing_commas(fixed)
        if missing_result['changed']:
            fixed = missing_result['result']
            changes.append('Added missing commas')
        
        # Fix string escaping
        escape_result = SyntaxFixer.fix_string_escapes(fixed)
        if escape_result['changed']:
            fixed = escape_result['result']
            changes.append('Fixed string escapes')
        
        # Balance brackets
        balance_result = SyntaxFixer.balance_brackets(fixed)
        if balance_result['changed']:
            fixed = balance_result['result']
            changes.append(f"Balanced brackets: {balance_result['details']}")
        
        return {'fixed': fixed, 'changes': changes}
    
    @staticmethod
    def remove_trailing_commas(json_str):
        """Remove trailing commas before } or ]"""
        original = json_str
        # Match comma followed by optional whitespace then } or ]
        result = re.sub(r',(\s*[}\]])', r'\1', json_str)
        return {
            'result': result,
            'changed': result != original
        }
    
    @staticmethod
    def add_missing_commas(json_str):
        """Add missing commas between elements"""
        original = json_str
        result = json_str
        
        # Between }{ add comma
        result = re.sub(r'}(\s*){', r'},\1{', result)
        
        # Between ][ add comma
        result = re.sub(r'](\s*)\[', r'],\1[', result)
        
        # Between }" add comma (end of value, start of key)
        result = re.sub(r'}(\s*)"', r'},\1"', result)
        
        # Between ]" add comma
        result = re.sub(r'](\s*)"', r'],\1"', result)
        
        # Between value and " (primitive value followed by key)
        result = re.sub(r'(\d|true|false|null)(\s*)"', r'\1,\2"', result)
        
        return {
            'result': result,
            'changed': result != original
        }
    
    @staticmethod
    def fix_string_escapes(json_str):
        """Fix common string escape issues"""
        original = json_str
        chars = list(json_str)
        in_string = False
        escaped = False
        changed = False
        i = 0
        
        while i < len(chars):
            char = chars[i]
            
            if escaped:
                # Check if it's a valid escape sequence
                valid_escapes = ['"', '\\', '/', 'b', 'f', 'n', 'r', 't', 'u']
                if char not in valid_escapes:
                    # Invalid escape - add another backslash
                    chars.insert(i, '\\')
                    i += 1
                    changed = True
                escaped = False
                i += 1
                continue
            
            if char == '\\':
                if in_string:
                    escaped = True
                i += 1
                continue
            
            if char == '"':
                in_string = not in_string
            
            i += 1
        
        result = ''.join(chars)
        
        return {
            'result': result,
            'changed': changed or result != original
        }
    
    @staticmethod
    def balance_brackets(json_str):
        """Balance brackets and braces"""
        stack = []
        pairs = {'{': '}', '[': ']'}
        closers = {'}': '{', ']': '['}
        in_string = False
        escaped = False
        
        # Track what needs closing
        for i, char in enumerate(json_str):
            if escaped:
                escaped = False
                continue
            
            if char == '\\':
                escaped = True
                continue
            
            if char == '"':
                in_string = not in_string
                continue
            
            if in_string:
                continue
            
            if char in pairs:
                stack.append(char)
            elif char in closers:
                expected = stack[-1] if stack else None
                if closers[char] == expected:
                    stack.pop()
        
        # Close unclosed brackets
        to_close = ''
        details = []
        
        while stack:
            open_bracket = stack.pop()
            close_bracket = pairs[open_bracket]
            to_close += close_bracket
            details.append(close_bracket)
        
        result = json_str + to_close
        
        return {
            'result': result,
            'changed': len(to_close) > 0,
            'details': f"Added closing: {', '.join(details)}" if details else ''
        }
    
    @staticmethod
    def complete_truncated_strings(json_str):
        """Try to complete truncated strings"""
        in_string = False
        escaped = False
        
        for char in json_str:
            if escaped:
                escaped = False
                continue
            
            if char == '\\':
                escaped = True
                continue
            
            if char == '"':
                in_string = not in_string
        
        # If we end inside a string, close it
        if in_string:
            return {
                'result': json_str + '"',
                'changed': True
            }
        
        return {
            'result': json_str,
            'changed': False
        }
