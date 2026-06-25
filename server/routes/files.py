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
    try:
        data = request.json
        current_app.storage_service.restore_item(data["path"])

        return jsonify({"success": True})
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400


@files_bp.route("/api/rename", methods=["POST"])
@login_required
def rename_item():
    try:
        data = request.json
        new_path = current_app.storage_service.rename_item(
            data["path"],
            data["new_name"]
        )

        return jsonify({
            "success": True,
            "path": new_path
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400


@files_bp.route("/api/download-multiple", methods=["POST"])
@login_required
def download_multiple_files():
    try:
        data = request.json or {}
        paths = data.get("paths", [])
        zip_buffer = current_app.storage_service.build_files_zip(paths)

        if zip_buffer.getbuffer().nbytes == 0:
            return jsonify({
                "success": False,
                "error": "No valid files selected"
            }), 400

        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"download_{timestamp}.zip"

        return send_file(
            zip_buffer,
            mimetype="application/zip",
            as_attachment=True,
            download_name=filename
        )
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400


@files_bp.route("/api/trash/restore-all", methods=["POST"])
@login_required
def restore_all_trash_items():
    try:
        data = request.json or {}
        path = data.get("path", "Trash")
        restored = current_app.storage_service.restore_all_items(path)

        return jsonify({
            "success": True,
            "restored": restored
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400


@files_bp.route("/api/trash/delete-all", methods=["POST"])
@login_required
def delete_all_trash_items():
    try:
        data = request.json or {}
        path = data.get("path", "Trash")
        deleted = current_app.storage_service.delete_all_items(path)

        return jsonify({
            "success": True,
            "deleted": deleted
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 400

