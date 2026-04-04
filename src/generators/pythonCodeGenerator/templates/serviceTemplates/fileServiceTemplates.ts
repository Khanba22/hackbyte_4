export const awsFileServiceTemplate = `
import os
import time
import boto3
from urllib.parse import urlparse
from botocore.exceptions import ClientError
from fastapi import UploadFile, HTTPException

class FileService:
    """
    Python implementation for AWS S3 file storage.
    This class will be initialized once and injected into FastAPI routers.
    """
    def __init__(self):
        # Initialize Boto3 client using environment variables
        self._s3 = boto3.client(
            's3',
            aws_access_key_id=os.environ.get('AWS_ACCESS_KEY_ID'),
            aws_secret_access_key=os.environ.get('AWS_SECRET_ACCESS_KEY'),
            region_name=os.environ.get('AWS_REGION'),
        )
        self._bucket_name = os.environ.get('AWS_S3_BUCKET_NAME')
        if not self._bucket_name:
            raise ValueError("AWS_S3_BUCKET_NAME environment variable not set.")

    async def upload_file(self, file: UploadFile) -> str:
        """Uploads a file read from a FastAPI request to S3."""
        key = f"{int(time.time())}-{file.filename}"
        try:
            file_content = await file.read() 
            self._s3.put_object(
                Bucket=self._bucket_name,
                Key=key,
                Body=file_content,
                ContentType=file.content_type,
            )
            # Construct the public URL
            region = os.environ.get('AWS_REGION', 'us-east-1')
            return f"https://{self._bucket_name}.s3.{region}.amazonaws.com/{key}"
        except ClientError as e:
            print(f'AWS S3 upload error: {e}')
            raise HTTPException(status_code=500, detail="Failed to upload file to S3")

    async def delete_file(self, file_url: str) -> None:
        """Deletes a file from S3 using its public URL."""
        try:
            url_path = urlparse(file_url).path
            # Extract the key (path without leading slash)
            key = url_path.lstrip('/') 
            
            self._s3.delete_object(
                Bucket=self._bucket_name,
                Key=key,
            )
        except ClientError as e:
            print(f'AWS S3 delete error: {e}')
            raise HTTPException(status_code=500, detail="Failed to delete file from S3")
`

export const googleFileServiceTemplate = `
import os
import time
from urllib.parse import urlparse
from fastapi import UploadFile, HTTPException
from google.cloud import storage
from google.oauth2 import service_account

class FileService:
    """
    Python implementation for Google Cloud Storage file storage.
    """
    def __init__(self):
        # Explicit credentials matching the Node.js template structure
        creds_info = {
            'client_email': os.environ.get('GCLOUD_CLIENT_EMAIL'),
            # Private key needs to be correctly parsed if passed via ENV
            'private_key': os.environ.get('GCLOUD_PRIVATE_KEY', '').replace('\\n', '\n'),
            'token_uri': 'https://oauth2.googleapis.com/token',
        }
        
        credentials = service_account.Credentials.from_service_account_info(creds_info)
        
        self._storage_client = storage.Client(
            project=os.environ.get('GCLOUD_PROJECT_ID'),
            credentials=credentials
        )
        bucket_name = os.environ.get('GCLOUD_BUCKET_NAME')
        if not bucket_name:
            raise ValueError("GCLOUD_BUCKET_NAME environment variable not set.")
        self._bucket = self._storage_client.bucket(bucket_name)


    async def upload_file(self, file: UploadFile) -> str:
        """Uploads a file read from a FastAPI request to GCS."""
        blob_name = f"{int(time.time())}-{file.filename}"
        try:
            file_content = await file.read() 
            blob = self._bucket.blob(blob_name)
            
            # Upload from string is used for content read into memory
            blob.upload_from_string(
                file_content, 
                content_type=file.content_type,
            )
            
            # Set public read access to match Node.js template
            blob.acl.clear()
            blob.acl.add_user_permission('allUsers', 'READER')
            blob.acl.save()
            
            return blob.public_url
        except Exception as e:
            print(f'Google Cloud Storage upload error: {e}')
            raise HTTPException(status_code=500, detail="Failed to upload file to Google Cloud Storage")

    async def delete_file(self, file_url: str) -> None:
        """Deletes a file from GCS using its public URL."""
        try:
            url_path = urlparse(file_url).path
            # The file name is typically the last part of the path
            blob_name = url_path.split('/')[-1]
            blob = self._bucket.blob(blob_name)
            
            blob.delete()
        except Exception as e:
            print(f'Google Cloud Storage delete error: {e}')
            raise HTTPException(status_code=500, detail="Failed to delete file from Google Cloud Storage")
`

export const azureFileServiceTemplate = `
import os
import time
from urllib.parse import urlparse
from fastapi import UploadFile, HTTPException
from azure.storage.blob.aio import BlobServiceClient
from azure.core.exceptions import ResourceNotFoundError

# Using the async client (BlobServiceClient.from_connection_string) for proper async integration with FastAPI

class FileService:
    """
    Python implementation for Azure Blob Storage file service.
    """
    def __init__(self):
        connection_string = os.environ.get('AZURE_STORAGE_CONNECTION_STRING')
        self._container_name = os.environ.get('AZURE_CONTAINER_NAME')
        
        if not connection_string or not self._container_name:
            raise ValueError("AZURE_STORAGE_CONNECTION_STRING or AZURE_CONTAINER_NAME not set.")
        
        self._blob_service_client = BlobServiceClient.from_connection_string(connection_string)

    async def upload_file(self, file: UploadFile) -> str:
        """Uploads a file read from a FastAPI request to Azure Blob Storage."""
        blob_name = f"{int(time.time())}-{file.filename}"
        
        try:
            container_client = self._blob_service_client.get_container_client(self._container_name)
            block_blob_client = container_client.get_blob_client(blob_name)
            
            file_content = await file.read()
            
            # upload_blob is the async method
            await block_blob_client.upload_blob(
                file_content, 
                overwrite=True,
                blob_type="BlockBlob",
                content_settings={"content_type": file.content_type}
            )
            
            return block_blob_client.url
        except Exception as e:
            print(f'Azure Blob Storage upload error: {e}')
            raise HTTPException(status_code=500, detail="Failed to upload file to Azure Blob Storage")


    async def delete_file(self, file_url: str) -> None:
        """Deletes a file from Azure Blob Storage using its public URL."""
        try:
            url_path = urlparse(file_url).path
            # The blob name is the last component of the path
            blob_name = url_path.split('/')[-1]
            
            container_client = self._blob_service_client.get_container_client(self._container_name)
            block_blob_client = container_client.get_blob_client(blob_name)
            
            await block_blob_client.delete_blob()
        except ResourceNotFoundError:
            # Ignore if the resource is already gone, matching the Node.js soft delete logic
            pass
        except Exception as e:
            print(f'Azure Blob Storage delete error: {e}')
            raise HTTPException(status_code=500, detail="Failed to delete file from Azure Blob Storage")
`