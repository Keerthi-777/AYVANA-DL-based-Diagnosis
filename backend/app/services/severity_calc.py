# backend/app/services/severity_calc.py
from typing import Dict, List, Any

def calculate_severity(questions: List[Dict[str, Any]], answers: Dict[int, int]) -> Dict[str, Any]:
    """
    Calculate severity score based on questions and answers.
    
    Args:
        questions: List of question objects, each containing 'id', 'scores' list.
        answers: Dictionary mapping question_id -> selected_option_index.
    
    Returns:
        Dictionary with 'score' (percentage) and 'severity' (low/moderate/high).
    """
    total_score = 0
    max_possible = 0
    
    for q in questions:
        q_id = q['id']
        # Ensure q_id is int if needed; our answers use int keys
        # If questions have id as string like "q1", convert to int? 
        # Our answers dict uses int keys, but questions might store id as string.
        # In dataAgri.json and dataDerma.json, id is "q1", "q2" etc. 
        # But in severity.py, they use req.answers Dict[int, int] – they expect int keys.
        # We need to map question id to answer. We'll assume questions have 'id' as int or we convert.
        
        # For safety, we'll handle both int and string id by converting to string for lookup?
        # But the passed answers dict has int keys. We'll assume question['id'] is int.
        # If it's string like "q1", we'll extract number or convert.
        # Let's adapt to the data structure: in dataAgri.json, id is "q1". So we need to parse.
        # We'll convert question id to integer by stripping 'q'.
        
        # Extract numeric part
        if isinstance(q_id, str) and q_id.startswith('q'):
            q_num = int(q_id[1:])
        else:
            q_num = int(q_id)
        
        selected = answers.get(q_num)
        if selected is None:
            # If a question is not answered, treat as 0? But should not happen if all answered.
            selected = 0
        
        scores = q['scores']
        # Ensure selected index is within bounds
        if selected < len(scores):
            total_score += scores[selected]
        else:
            total_score += 0  # fallback
        
        max_possible += max(scores)
    
    # Calculate percentage
    percentage = int(round((total_score / max_possible) * 100)) if max_possible > 0 else 0
    
    # Determine severity level
    if percentage > 60:
        severity = "high"
    elif percentage > 30:
        severity = "moderate"
    else:
        severity = "low"
    
    return {
        "score": percentage,
        "severity": severity,
        "total_score": total_score,
        "max_possible": max_possible
    }