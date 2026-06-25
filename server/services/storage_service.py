from pathlib import Path
from werkzeug.utils import secure_filename
from datetime import datetime
from io import BytesIO
import zipfile

import os
import shutil

class StorageService:

    def __init__(self, storage_root, config):
        self.storage_root = Path(storage_root).resolve()
        self.config = config
    
    def _safe_path(self, relative_path=""):
        """
        Prevent path traversal attacks.
        """

        target = (self.storage_root / relative_path).resolve()

        if not str(target).startswith(str(self.storage_root)):
            raise ValueError("Invalid path")
        
        return target
    
    def list_directory(self, relative_path=""):

        target = self._safe_path(relative_path)

        folders = []
        files = []

        for item in target.iterdir():

            stat = item.stat()

            info = {
                "name": item.name,
                "path": self.normalize_path(item.relative_to(self.storage_root)),
                "modified": datetime.fromtimestamp(
                    stat.st_mtime
                ).isoformat()
            }

            info["type"] = "folder" if item.is_dir() else "file"

            if item.is_dir():
                folders.append(info)
            
            else:
                info["size"] = item.stat().st_size
                files.append(info)

        return {
            "current_path": self.normalize_path(relative_path),
            "folders": sorted(folders, key=lambda x: x["name"]),
            "files": sorted(files, key=lambda x: x["name"])
        }
    
    def create_folder(self, parent_path, folder_name):
        
        if self.is_reserved_name(folder_name):
            raise ValueError("Reserved folder name")

        target = self._safe_path(parent_path)

        new_folder = target / folder_name

        new_folder.mkdir(exist_ok=True)

        return True
    
    def delete_item(self, relative_path):

        if (self.normalize_path(relative_path)=="Trash"):
            raise ValueError("Trash folder cannot be deleted")

        if self.is_trash_path(relative_path):
            self.permanent_delete(relative_path)
        else:
            self.move_to_trash(relative_path)
        
        return True

    def restore_item(self, trash_path):

        if not self.is_trash_path(trash_path):
            raise ValueError("Not a trash item")
        
        source = self._safe_path(trash_path)
        original_path = (trash_path.replace("Trash/", "", 1))
        destination = self._safe_path(original_path)
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(source),str(destination))

        return True

    def restore_all_items(self, trash_dir_path="Trash"):

        normalized = self.normalize_path(trash_dir_path)
        if not self.is_trash_path(normalized):
            raise ValueError("Bulk restore is only allowed in Trash")

        target_dir = self._safe_path(normalized)
        if not target_dir.exists() or not target_dir.is_dir():
            return 0

        restored_count = 0
        for item in target_dir.iterdir():
            relative = self.normalize_path(item.relative_to(self.storage_root))
            self.restore_item(relative)
            restored_count += 1

        return restored_count

    def delete_all_items(self, trash_dir_path="Trash"):

        normalized = self.normalize_path(trash_dir_path)
        if not self.is_trash_path(normalized):
            raise ValueError("Bulk delete is only allowed in Trash")

        target_dir = self._safe_path(normalized)
        if not target_dir.exists() or not target_dir.is_dir():
            return 0

        deleted_count = 0
        for item in target_dir.iterdir():
            relative = self.normalize_path(item.relative_to(self.storage_root))
            self.permanent_delete(relative)
            deleted_count += 1

        return deleted_count

    def rename_item(self, relative_path, new_name):

        normalized = self.normalize_path(relative_path)
        if not normalized:
            raise ValueError("Cannot rename root")

        if normalized == "Trash":
            raise ValueError("Trash folder cannot be renamed")

        clean_name = (new_name or "").strip()
        if not clean_name:
            raise ValueError("New name is required")

        if any(char in clean_name for char in '<>:"/\\|?*'):
            raise ValueError("Invalid name")

        source = self._safe_path(normalized)
        destination = source.with_name(clean_name)

        if destination.exists():
            raise ValueError("A file or folder with that name already exists")

        source.rename(destination)

        return self.normalize_path(destination.relative_to(self.storage_root))

    
    def save_file(self, file, relative_path=""):

        target_dir = self._safe_path(relative_path)

        filename = secure_filename(file.filename)

        destination = target_dir / filename

        file.save(destination)

        return {
            "filename": filename,
            "path": self.normalize_path(destination.relative_to(self.storage_root))
        }
    
    def is_trash_path(self, relative_path):
        return (
            self.normalize_path(relative_path) == "Trash"
            or
            self.normalize_path(relative_path).startswith("Trash/")
            )

    def move_to_trash(self, relative_path):

        source = self._safe_path(relative_path)
        trash_root = self._safe_path("Trash")
        destination = trash_root / relative_path

        destination.parent.mkdir(
            parents=True,
            exist_ok=True
        )

        shutil.move(
            str(source),
            str(destination)
        )
    
    def permanent_delete(self, relative_path):
        target = self._safe_path(relative_path)
        if target.is_file():
            target.unlink()
        elif target.is_dir():
            shutil.rmtree(target)

    def is_reserved_name(self, folder_name):
        reserved = {
            name.lower()
            for name in self.config["storage"].get(
                "reserved_names",
                []
            )
        }
        return (folder_name.lower() in reserved)

    def is_protected_path(self, relative_path):
        normalized = self.normalize_path(relative_path)
        root_folder = normalized.split("/")[0] if normalized else ""

        return (root_folder in self.get_system_folders())

    def get_system_folders(self):

        return set(
            self.config["storage"].get("system_folders", [])
        )

    def get_file_path(self, relative_path):
        
        return self._safe_path(relative_path)

    def build_files_zip(self, relative_paths):

        if not relative_paths:
            raise ValueError("No files selected")

        buffer = BytesIO()

        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
            for relative_path in relative_paths:
                normalized = self.normalize_path(relative_path)
                target = self._safe_path(normalized)

                if not target.exists() or not target.is_file():
                    continue

                arc_name = Path(normalized).name
                if arc_name in zip_file.namelist():
                    arc_name = normalized.replace("/", "_")

                zip_file.write(target, arcname=arc_name)

        buffer.seek(0)
        return buffer
    
    def normalize_path(self, path):
        return str(path).replace("\\", "/")
