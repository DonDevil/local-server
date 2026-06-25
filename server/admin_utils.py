from functools import wraps
from flask import session, jsonify

def admin_required(func):

    @wraps(func)
    def wrapper(*args, **kwargs):

        if not session.get("is_admin"):

            return jsonify({
                "success": False,
                "error": "Admin access required"
            }), 403

        return func(*args, **kwargs)

    return wrapper