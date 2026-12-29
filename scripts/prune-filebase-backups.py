#!/usr/bin/env python3
"""Delete only expired encrypted backup objects under one approved prefix."""
import os
from datetime import datetime, timedelta, timezone

import boto3
from botocore.config import Config

bucket = os.environ["FILEBASE_BUCKET"].strip()
prefix = os.environ["FILEBASE_BACKUP_PREFIX"].strip().strip("/") + "/"
retention_days = int(os.environ.get("FILEBASE_BACKUP_RETENTION_DAYS", "14"))
if retention_days < 7:
    raise SystemExit("Backup retention must be at least 7 days.")
if prefix not in ("database/", "supabase-storage/"):
    raise SystemExit("Refusing to prune outside the database/ or supabase-storage/ prefixes.")

client = boto3.client(
    "s3",
    endpoint_url=os.environ.get("FILEBASE_ENDPOINT", "https://s3.filebase.io"),
    region_name=os.environ.get("FILEBASE_REGION", "auto"),
    aws_access_key_id=os.environ["FILEBASE_ACCESS_KEY"],
    aws_secret_access_key=os.environ["FILEBASE_SECRET_KEY"],
    config=Config(signature_version="s3v4", retries={"max_attempts": 4}),
)
cutoff = datetime.now(timezone.utc) - timedelta(days=retention_days)
expired = []
expired_bytes = 0
for page in client.get_paginator("list_objects_v2").paginate(Bucket=bucket, Prefix=prefix):
    for item in page.get("Contents", []):
        modified = item["LastModified"]
        if modified.tzinfo is None:
            modified = modified.replace(tzinfo=timezone.utc)
        if modified < cutoff:
            expired.append({"Key": item["Key"]})
            expired_bytes += item["Size"]

deleted = 0
for offset in range(0, len(expired), 1000):
    batch = expired[offset:offset + 1000]
    response = client.delete_objects(
        Bucket=bucket,
        Delete={"Objects": batch, "Quiet": True},
    )
    errors = response.get("Errors", [])
    if errors:
        raise RuntimeError(f"Filebase failed to delete expired backup objects: {errors[:3]}")
    deleted += len(batch)

print(
    f"Pruned {deleted} expired objects under {prefix}; "
    f"freed {expired_bytes} bytes. Retention: {retention_days} days."
)
