from flask import (
    Blueprint,
    request,
    jsonify,
    session,
    current_app
)

auth_bp = Blueprint(
    "auth",
    __name__,
    url_prefix="/auth"
    )

@auth_bp.route("/login",methods=["POST"])
def login():
    data = request.get_json()

    username_or_email = (
        data.get("username")
        or
        data.get("email")
    )

    password = data.get("password")

    user_service = current_app.user_service

    user = user_service.authenticate(
        username_or_email,
        password
    )

    if not user:
        return jsonify({
            "success": False,
            "error": "Invalid credentials"
        }), 401
    
    session["user_id"] = user["id"]
    session["username"] = user["username"]
    session["is_admin"] = user["is_admin"]

    return jsonify({
        "success": True,
        "user": {
            "username": user["username"],
            "is_admin": user["is_admin"]
        }
    })

@auth_bp.route("/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "success": True
    })

@auth_bp.route("/me", methods=["GET"])
def me():

    if "user_id" not in session:

        return jsonify({
            "authenticated": False
        })
    
    return jsonify({
        "authenticated": True,
        "user": {
            "id": session["user_id"],
            "username": session["username"],
            "is_admin": session["is_admin"]
        }
    })