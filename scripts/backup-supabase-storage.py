#!/usr/bin/env python3
"""Download every object in the private AMG Supabase Storage bucket into a local archive."""
import json
import os
import pathlib
import tarfile
import tempfile
import urllib.error
import urllib.parse
import urllib.request

base_url = os.environ["SUPABASE_URL"].strip().rstrip("/")
service_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()
bucket = os.environ.get("SUPABASE_BUCKET", "amg-library-files").strip()
if not base_url.startswith("https://") or not service_key or not bucket:
    raise SystemExit("SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_BUCKET are required.")

headers = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}

def request_json(url, payload):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data, headers={**headers, "Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=90) as response:
        return json.load(response)

def download_object(key, destination):
    encoded = "/".join(urllib.parse.quote(part, safe="") for part in key.split("/"))
    url = f"{base_url}/storage/v1/object/{urllib.parse.quote(bucket, safe='')}/{encoded}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=180) as response, open(destination, "wb") as output:
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            output.write(chunk)

def walk(prefix=""):
    offset = 0
    while True:
        items = request_json(
            f"{base_url}/storage/v1/object/list/{urllib.parse.quote(bucket, safe='')}",
            {"prefix": prefix, "limit": 1000, "offset": offset, "sortBy": {"column": "name", "order": "asc"}},
        )
        if not isinstance(items, list):
            raise RuntimeError(f"Unexpected Storage list response for prefix {prefix!r}.")
        for item in items:
            name = item.get("name")
            if not name or name in (".", "..") or "/" in name or "\\\\" in name:
                continue
            key = f"{prefix}{name}"
            if item.get("id") is None and item.get("metadata") is None:
                yield from walk(key + "/")
            else:
                yield key
        if len(items) < 1000:
            break
        offset += len(items)

with tempfile.TemporaryDirectory(prefix="amg-storage-backup-") as temp:
    root = pathlib.Path(temp)
    archive_path = root / "amg-library-supabase-storage.tar.gz"
    count = 0
    with tarfile.open(archive_path, "w:gz") as archive:
        for key in walk():
            target = root / "objects" / pathlib.PurePosixPath(key)
            target.parent.mkdir(parents=True, exist_ok=True)
            download_object(key, target)
            archive.add(target, arcname=key, recursive=False)
            count += 1
    if count == 0:
        raise SystemExit("Storage bucket returned no files; refusing to publish an empty backup.")
    print(f"Downloaded and archived {count} Storage objects.")
    os.replace(archive_path, os.environ["BACKUP_ARCHIVE"])
