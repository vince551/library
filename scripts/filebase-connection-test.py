#!/usr/bin/env python3
"""Perform a small, temporary private-object round trip against Filebase."""
import os
import uuid

import boto3
from botocore.config import Config

client = boto3.client(
    "s3",
    endpoint_url=os.environ.get("FILEBASE_ENDPOINT", "https://s3.filebase.io"),
    region_name=os.environ.get("FILEBASE_REGION", "auto"),
    aws_access_key_id=os.environ["FILEBASE_ACCESS_KEY"],
    aws_secret_access_key=os.environ["FILEBASE_SECRET_KEY"],
    config=Config(signature_version="s3v4", retries={"max_attempts": 3}),
)
bucket = os.environ["FILEBASE_BUCKET"]
key = f"healthchecks/amg-library-{uuid.uuid4().hex}.txt"
payload = b"AMG Library Filebase private storage round-trip check."
uploaded = False
try:
    client.put_object(Bucket=bucket, Key=key, Body=payload, ContentType="text/plain")
    uploaded = True
    result = client.get_object(Bucket=bucket, Key=key)
    body = result["Body"].read()
    if body != payload:
        raise RuntimeError("Filebase round-trip returned different bytes.")
    head = client.head_object(Bucket=bucket, Key=key)
    if head["ContentLength"] != len(payload):
        raise RuntimeError("Filebase object size verification failed.")
    print("Filebase private bucket passed upload, download, content and size verification.")
finally:
    if uploaded:
        client.delete_object(Bucket=bucket, Key=key)
        print("Temporary Filebase health-check object removed.")
