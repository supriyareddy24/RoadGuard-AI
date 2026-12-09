from pathlib import Path
import uuid
from PIL import Image, UnidentifiedImageError
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename


def ensure_upload_dirs(upload_root: str) -> dict[str, Path]:
    """Ensure the upload root and subdirectories exist on disk."""
    root = Path(upload_root).resolve()
    detections_dir = root / "detections"
    reports_dir = root / "reports"
    root.mkdir(parents=True, exist_ok=True)
    detections_dir.mkdir(parents=True, exist_ok=True)
    reports_dir.mkdir(parents=True, exist_ok=True)
    return {
        "root": root,
        "detections": detections_dir,
        "reports": reports_dir,
    }


def validate_image_upload(
    file_storage: FileStorage | None,
    allowed_extensions: set[str],
    max_bytes: int,
) -> tuple[bool, str | None]:
    """Validate uploaded image extension, size, and readable image header."""
    if file_storage is None or not file_storage.filename:
        return False, "No image file was provided."

    safe_name = secure_filename(file_storage.filename)
    extension = Path(safe_name).suffix.lower()
    if extension not in allowed_extensions:
        allowed_list = ", ".join(sorted(allowed_extensions))
        return False, f"Unsupported image format '{extension or 'unknown'}'. Allowed: {allowed_list}."

    stream = file_storage.stream
    stream.seek(0, 2)
    size_bytes = stream.tell()
    stream.seek(0)

    if size_bytes == 0:
        return False, "Uploaded image file is empty."

    if size_bytes > max_bytes:
        max_mb = max_bytes / (1024 * 1024)
        return False, f"Image exceeds maximum allowed size of {max_mb:.0f} MB."

    try:
        with Image.open(stream) as img:
            img.verify()
    except (UnidentifiedImageError, OSError):
        stream.seek(0)
        return False, "Uploaded file is not a valid JPG or PNG image."

    stream.seek(0)
    return True, None


def save_uploaded_image(
    file_storage: FileStorage,
    upload_root: str,
    subfolder: str = "reports",
) -> str:
    """Save a validated image inside upload_root/<subfolder> and return its relative path."""
    ensure_upload_dirs(upload_root)
    original = secure_filename(file_storage.filename or "upload.jpg")
    extension = Path(original).suffix.lower() or ".jpg"
    stem = Path(original).stem[:40] or "image"
    unique_name = f"{uuid.uuid4().hex[:12]}_{stem}{extension}"

    target_dir = Path(upload_root).resolve() / subfolder
    target_path = target_dir / unique_name
    file_storage.save(target_path)
    return f"{subfolder}/{unique_name}"


def delete_stored_file(relative_path: str | None, upload_root: str) -> bool:
    """Safely delete a file inside upload_root if it exists."""
    if not relative_path:
        return False

    root = Path(upload_root).resolve()
    candidate = (root / relative_path).resolve()
    try:
        candidate.relative_to(root)
    except ValueError:
        return False

    if candidate.is_file():
        candidate.unlink()
        return True
    return False
