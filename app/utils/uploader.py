import boto3
import requests
from botocore.exceptions import NoCredentialsError
import re

def upload_to_s3(file_bytes, filename, content_type, endpoint, region, bucket, access_key, secret_key, path_prefix=""):
    """
    Upload file to S3 compatible storage.
    """
    session = boto3.session.Session()
    s3_client = session.client(
        service_name='s3',
        region_name=region,
        endpoint_url=endpoint if endpoint else None,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key
    )
    
    # Ensure path prefix ends with slash if not empty
    if path_prefix and not path_prefix.endswith('/'):
        path_prefix += '/'
        
    object_name = f"{path_prefix}{filename}"
    
    try:
        s3_client.put_object(
            Bucket=bucket,
            Key=object_name,
            Body=file_bytes,
            ContentType=content_type,
            ACL='public-read' # Try to make it public by default, might fail on some policies
        )
        
        # Construct URL
        # Logic varies by provider, but generally: endpoint/bucket/key or bucket.endpoint/key
        # Simple generic fallback:
        if endpoint:
            # Check if endpoint already includes bucket (virtual host style)
            if bucket in endpoint:
                 url = f"{endpoint}/{object_name}"
            else:
                 # Path style
                 url = f"{endpoint}/{bucket}/{object_name}"
        else:
            # AWS Standard
            url = f"https://{bucket}.s3.{region}.amazonaws.com/{object_name}"
            
        return {"success": True, "url": url}
        
    except Exception as e:
        return {"success": False, "error": str(e)}

def upload_custom_http(file_bytes, filename, content_type, url, token=None):
    """
    Upload file to custom HTTP endpoint via POST FormData.
    """
    headers = {}
    if token:
        headers['Authorization'] = f"Bearer {token}"
    
    files = {
        'file': (filename, file_bytes, content_type)
    }
    
    try:
        response = requests.post(url, headers=headers, files=files, timeout=30)
        
        # Try to parse JSON
        try:
            json_resp = response.json()
        except:
            return {"success": True, "raw": response.text, "note": "Could not parse JSON"}
            
        # Try to find a URL in the JSON
        found_url = extract_url_from_json(json_resp)
        
        return {
            "success": True, 
            "json": json_resp, 
            "extracted_url": found_url
        }
        
    except Exception as e:
        return {"success": False, "error": str(e)}

def extract_url_from_json(data):
    """
    Recursively search for a value that looks like an HTTP URL.
    """
    if isinstance(data, str):
        if re.match(r'^https?://', data):
            return data
    elif isinstance(data, dict):
        # Prioritize keys like 'url', 'link', 'src'
        for key in ['url', 'link', 'data', 'src', 'path']:
            if key in data:
                res = extract_url_from_json(data[key])
                if res: return res
        # Then search all
        for v in data.values():
            res = extract_url_from_json(v)
            if res: return res
    elif isinstance(data, list):
        for item in data:
            res = extract_url_from_json(item)
            if res: return res
            
    return None
