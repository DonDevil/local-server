from flask import Blueprint, jsonify, request, current_app
from flask import send_file
from server.auth_utils import login_required


from datetime import datetime

files_bp = Blueprint("files", __name__)


@files_bp.route("/api/files", methods=["GET"])
@login_required
def list_files():

    path = request.args.get("path", "")

    data = current_app.storage_service.list_directory(path)

    return jsonify(data)

@files_bp.route("/api/mkdir", methods=["POST"])
@login_required
def create_folder():

    try:
        data = request.json

        current_app.storage_service.create_folder(
            data.get("parent_path", ""),
            data["folder_name"]
        )

        return jsonify({
            "success": True
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "err": str(e)
        }), 400

@files_bp.route("/api/delete", methods=["POST"])
@login_required
def delete_item():

    try:
        data = request.json

        current_app.storage_service.delete_item(
            data["path"]
        )

        return jsonify({
            "success": True
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400

@files_bp.route("/api/upload", methods=["POST"])
@login_required
def upload_file():

    try:

        if "file" not in request.files:
            return jsonify({
                "success": False,
                "error": "No file supplied"
            }), 400
        
        
        file = request.files["file"]

        if file.filename == "":
            return jsonify({
                "success": False,
                "error": "No file selected"
            }), 400
        
        path = request.form.get("path", "")

        result = current_app.storage_service.save_file(
            file,
            path
        )
        
        return jsonify({
            "success": True,
            "file": result
        })
    
    except Exception as e:

        return jsonify({
            "success": False,
            "error": str(e)
        }), 400

@files_bp.route("/api/download")
@login_required
def download_file():

    try:

        path = request.args.get("path")

        target = current_app.storage_service.get_file_path(path)

        return send_file(
            target,
            as_attachment=True
        )
    
    except Exception as e:

        return jsonify({
            "success": False,
            "error": str(e)
        }), 400
    
@files_bp.route("/api/restore",methods=["POST"])
@login_required
def restore_item():
    
    data = request.json
    current_app.storage_service.restore_item(data["path"])

    return jsonify({"success": True})

