"""
Supabase Storage Service

Handles image upload, download, signed URL generation, and deletion
using Supabase Storage. Keeps the bucket private; access is via
time-limited signed URLs.
"""
from __future__ import annotations

import os
import uuid
from typing import Optional
from io import BytesIO

from app.core.config import settings


class SupabaseStorageService:
    def __init__(self) -> None:
        try:
            from supabase import create_client
        except ImportError as exc:
            raise RuntimeError(
                "supabase package is not installed. "
                "Install it with: pip install supabase"
            ) from exc

        url = settings.SUPABASE_URL
        key = settings.SUPABASE_SERVICE_ROLE_KEY
        if not url or not key:
            raise RuntimeError(
                "Supabase is not configured. Set SUPABASE_URL and "
                "SUPABASE_SERVICE_ROLE_KEY in backend .env."
            )

        self._client = create_client(url, key)
        self._bucket = settings.SUPABASE_STORAGE_BUCKET

    def upload_image(
        self,
        project_id: int,
        location_id: int,
        scan_id: int,
        filename: str,
        content: bytes,
        content_type: str = "image/jpeg",
    ) -> str:
        ext = os.path.splitext(filename)[1].lower()
        if not ext:
            if content_type == "image/png":
                ext = ".png"
            elif content_type == "image/webp":
                ext = ".webp"
            else:
                ext = ".jpg"
        storage_path = (
            f"projects/{project_id}/locations/{location_id}/scans/{scan_id}"
            f"/{uuid.uuid4()}{ext}"
        )
        self._client.storage.from_(self._bucket).upload(
            storage_path,
            content,
            {"content-type": content_type, "upsert": "true"},
        )
        return storage_path

    def get_signed_url(self, storage_path: str, expires_in: int = 3600) -> str:
        result = self._client.storage.from_(self._bucket).create_signed_url(
            storage_path, expires_in
        )
        signed_url = result.get("signedUrl") or result.get("signed_url")
        if not signed_url:
            raise RuntimeError(f"Failed to create signed URL for {storage_path}")
        return signed_url

    def download_bytes(self, storage_path: str) -> bytes:
        result = self._client.storage.from_(self._bucket).download(storage_path)
        if isinstance(result, bytes):
            return result
        if hasattr(result, "read"):
            return result.read()
        return bytes(result)

    def delete_image(self, storage_path: str) -> None:
        self._client.storage.from_(self._bucket).remove([storage_path])

    def exists(self, storage_path: str) -> bool:
        result = self._client.storage.from_(self._bucket).list(
            os.path.dirname(storage_path)
        )
        if not result:
            return False
        basename = os.path.basename(storage_path)
        return any(item.get("name") == basename for item in result)


def get_storage_service() -> SupabaseStorageService:
    return SupabaseStorageService()
