#!/usr/bin/env python3
"""Mirror private Supabase Storage objects to the private Filebase S3 bucket.

This is additive: it never deletes destination objects. It refuses to exceed a
conservative 4.5 GiB free-tier storage ceiling.
"""
import json
import os
import urllib.parse
import urllib.request

import boto3
from botocore.config import Config

supabase_url = os.environ["SUPABASE_URL"].strip().rstrip("/")
service_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"].strip()
supabase_bucket = os.environ.get("SUPABASE_BUCKET", "amg-library-files").strip()
filebase_bucket = os.environ["FILEBASE_BUCKET"].strip()
endpoint = os.environ.get("FILEBASE_ENDPOINT", "https://s3.filebase.io").strip()
region = os.environ.get("FILEBASE_REGION", "us-east-1").strip()
max_bytes = int(os.environ.get("FILEBASE_MAX_BYTES", str(int(4.5 * 1024**3))))
if not all([supabase_url.startswith("https://"), service_key, supabase_bucket, filebase_bucket]):
    raise SystemExit("Supabase and Filebase settings are required.")

s3 = boto3.client(
    "s3",
    endpoint_url=endpoint,
    region_name=region,
    aws_access_key_id=os.environ["FILEBASE_ACCESS_KEY"],
    aws_secret_access_key=os.environ["FILEBASE_SECRET_KEY"],
    config=Config(signature_version="s3v4", retries={"max_attempts": 4}),
)
headers = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}

def list_source(prefix=""):
    offset = 0
    while True:
        url = f"{supabase_url}/storage/v1/object/list/{urllib.parse.quote(supabase_bucket, safe='')}"
        payload = json.dumps({
            "prefix": prefix, "limit": 1000, "offset": offset,
            "sortBy": {"column": "name", "order": "asc"},
        }).encode()
        req = urllib.request.Request(
            url, data=payload,
            headers={**headers, "Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=90) as response:
            items = json.load(response)
        if not isinstance(items, list):
            raise RuntimeError(f"Unexpected Supabase listing for {prefix!r}.")
        for item in items:
            name = item.get("name")
            if not name or name in (".", "..") or "/" in name or "\\\\" in name:
                continue
            key = f"{prefix}{name}"
            if item.get("id") is None and item.get("metadata") is None:
                yield from list_source(key + "/")
            else:
                metadata = item.get("metadata") or {}
                size = metadata.get("size")
                if size is None:
                    raise RuntimeError(f"Supabase did not provide a size for {key}; refusing an unsafe quota estimate.")
                yield key, int(size), metadata.get("mimetype") or "application/octet-stream"
        if len(items) < 1000:
            break
        offset += len(items)

source = list(list_source())
if not source:
    raise SystemExit("Supabase bucket is empty; refusing to treat an empty source as a valid mirror.")
source_total = sum(size for _, size, _ in source)
if source_total > max_bytes:
    raise SystemExit(f"Source uses {source_total} bytes, above the configured Filebase safety ceiling of {max_bytes}; no objects uploaded.")

existing = {}
paginator = s3.get_paginator("list_objects_v2")
for page in paginator.paginate(Bucket=filebase_bucket):
    for obj in page.get("Contents", []):
        existing[obj["Key"]] = obj["Size"]
existing_total = sum(existing.values())
if existing_total > max_bytes:
    raise SystemExit(f"Filebase already contains {existing_total} bytes, above the safety ceiling; no objects uploaded.")
additional_bytes = sum(size for key, size, _ in source if existing.get(key) != size)
if existing_total + additional_bytes > max_bytes:
    raise SystemExit(
        f"Mirroring would use {existing_total + additional_bytes} bytes including existing backups, "
        f"above the {max_bytes}-byte safety ceiling; no objects uploaded."
    )

copied = 0
skipped = 0
for key, expected_size, content_type in source:
    if existing.get(key) == expected_size:
        skipped += 1
        continue
    projected = existing_total - existing.get(key, 0) + expected_size
    if projected > max_bytes:
        raise SystemExit(f"Copying {key} would exceed the {max_bytes}-byte safety ceiling. Stopped before uploading this object.")
    encoded = "/".join(urllib.parse.quote(part, safe="") for part in key.split("/"))
    url = f"{supabase_url}/storage/v1/object/{urllib.parse.quote(supabase_bucket, safe='')}/{encoded}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=180) as response:
        body = response.read()
    if len(body) != expected_size:
        raise RuntimeError(f"Size verification failed for {key}: expected {expected_size}, received {len(body)}.")
    s3.put_object(Bucket=filebase_bucket, Key=key, Body=body, ContentType=content_type)
    head = s3.head_object(Bucket=filebase_bucket, Key=key)
    if head["ContentLength"] != expected_size:
        raise RuntimeError(f"Filebase verification failed for {key}.")
    existing_total = projected
    copied += 1
    print(f"Mirrored {key} ({expected_size} bytes).")

print(f"Mirror complete: {copied} copied, {skipped} already current, {existing_total} bytes stored.")
