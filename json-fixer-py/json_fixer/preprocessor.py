"""
Preprocessor - Clean up text pollution around JSON
"""

import re


class Preprocessor:
    """Strip markdown fences, explanatory text, and normalize"""
    
    @staticmethod
    def clean(input_text):
        """
        Clean raw LLM output
        
        Args:
            input_text (str): Raw LLM output
            
        Returns:
            str: Cleaned JSON string
        """
        if not input_text or not isinstance(input_text, str):
            return ''
        
        cleaned = input_text
        
        # Remove BOM if present
        if cleaned and ord(cleaned[0]) == 0xFEFF:
            cleaned = cleaned[1:]
        
        # Strip markdown code fences
        cleaned = Preprocessor.strip_markdown_fences(cleaned)
        
        # Remove common prefixes
        cleaned = Preprocessor.strip_explanatory_text(cleaned)
        
        # Trim whitespace
        cleaned = cleaned.strip()
        
        return cleaned
    
    @staticmethod
    def strip_markdown_fences(text):
        """Remove ```json and ``` wrappers"""
        # Match ```json or ``` with content
        fence_pattern = r'```(?:json)?\s*\n?([\s\S]*?)\n?```'
        match = re.search(fence_pattern, text)
        
        if match and match.group(1):
            return match.group(1).strip()
        
        # Try simpler pattern - just ``` at start and end
        if text.startswith('```') and text.endswith('```'):
            cleaned = text[3:-3]
            # Remove optional 'json' after opening fence
            cleaned = re.sub(r'^json\s*\n?', '', cleaned)
            return cleaned.strip()
        
        return text
    
    @staticmethod
    def strip_explanatory_text(text):
        """Remove common explanatory text patterns"""
        patterns = [
            r"^Here's the JSON:?\s*",
            r"^Here is the JSON:?\s*",
            r"^JSON:?\s*",
            r"^Response:?\s*",
            r"^Result:?\s*",
            r"^Output:?\s*",
        ]
        
        cleaned = text
        for pattern in patterns:
            cleaned = re.sub(pattern, '', cleaned, flags=re.IGNORECASE)
        
        return cleaned.strip()
    
    @staticmethod
    def extract_json(text):
        """
        Try to extract JSON from mixed content
        Looks for first { or [ and last } or ]
        """
        # First try basic clean
        cleaned = text.strip()
        
        # Find first { or [
        start_match = re.search(r'[{\[]', cleaned)
        if not start_match:
            return cleaned
        
        start = start_match.start()
        
        # Find last } or ] (search from the end)
        end = -1
        for i in range(len(cleaned) - 1, start - 1, -1):
            if cleaned[i] in '}]':
                end = i + 1
                break
        
        if end == -1:
            return cleaned
        
        extracted = cleaned[start:end]
        
        # Now apply normal cleaning to the extracted portion
        return Preprocessor.clean(extracted)
