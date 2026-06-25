from flask import Blueprint, current_app, jsonify, request, session
from server.auth_utils import login_required
from server.admin_utils import admin_required

users_bp = Blueprint("users", __name__)

@users_bp.route("/api/users", methods=["GET"])
@login_required
@admin_required
def list_users():

    users = current_app.user_service.get_all_users()

    return jsonify({
        "success": True,
        "users": users
    })

@users_bp.route("/api/users/create",methods=["POST"])
@login_required
@admin_required
def create_user():

    data = request.get_json()

    current_app.user_service.create_user(
        username=data["username"],
        email=data["email"],
        password=data["password"],
        is_admin=data.get(
            "is_admin",
            False
        )
    )

    return jsonify({
        "success": True
    })

@users_bp.route("/api/users/delete", methods=["POST"])
@login_required
@admin_required
def delete_user():
    data = request.get_json()
    if data["user_id"] == session["user_id"]:
        return jsonify({
            "success": False,
            "error": "You cannot delete yourself"
        }), 400
    success = current_app.user_service.delete_user(
        user_id=data["user_id"]
    )
    if not success:
        return jsonify({
            "success": False,
            "username" : data["user_id"]
        }), 404
    return jsonify({
        "success": True,
        "username" : data["user_id"]
    })

@users_bp.route("/api/users/set-active", methods=["POST"])
@login_required
@admin_required
def set_active():
    data = request.get_json()

    if data["user_id"] == session["user_id"]:
        return jsonify({
            "success": False,
            "error": "You cannot disable yourself"
        }), 400
    
    current_app.user_service.set_active(
        user_id=data["user_id"],
        active=data["active"]
    )

    return jsonify({
        "success": True
    })