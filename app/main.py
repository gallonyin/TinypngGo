from fastapi import FastAPI, UploadFile, File, Form
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.requests import Request
from fastapi.responses import StreamingResponse, JSONResponse
from app.utils.image_processor import process_image
from app.utils.uploader import upload_to_s3, upload_custom_http
import io
import os
from dotenv import load_dotenv
from urllib.parse import quote

load_dotenv()

root_path = os.getenv("PIC_TOOL_ROOT_PATH", "")
# Remove root_path from FastAPI init to ensure it matches the stripped path from Nginx correctly
app = FastAPI()

app.mount("/static", StaticFiles(directory="app/static"), name="static")
# Mount uploads directory for local serving
app.mount("/pic_tool_bed", StaticFiles(directory="uploads"), name="uploads")
templates = Jinja2Templates(directory="app/templates")

@app.get("/")
async def read_root(request: Request):
    # Pass root_path to template for static asset generation
    return templates.TemplateResponse("index.html", {
        "request": request, 
        "root_path": root_path
    })

@app.post("/api/process")
async def process_image_endpoint(
    file: UploadFile = File(...),
    width: int = Form(None),
    height: int = Form(None),
    max_kb: int = Form(None)
):
    contents = await file.read()
    original_filename = file.filename
    
    processed_bytes, mime_type, filename = process_image(
        contents, 
        original_filename, 
        target_width=width, 
        target_height=height, 
        max_kb=max_kb
    )
    
    # URL encode filename for header compatibility
    safe_filename = quote(filename)
    
    return StreamingResponse(
        io.BytesIO(processed_bytes), 
        media_type=mime_type,
        headers={
            "Content-Disposition": f"attachment; filename={safe_filename}",
            "X-Processed-Size": str(len(processed_bytes))
        }
    )

@app.post("/api/upload")
async def upload_endpoint(
    request: Request,
    file: UploadFile = File(...),
    type: str = Form(...), # 's3', 'custom', 'local'
    # S3 Params
    endpoint: str = Form(None),
    region: str = Form(None),
    bucket: str = Form(None),
    access_key: str = Form(None),
    secret_key: str = Form(None),
    path_prefix: str = Form(""),
    # Custom Params
    upload_url: str = Form(None),
    token: str = Form(None)
):
    contents = await file.read()
    
    if type == 'local':
        # Built-in lightweight storage
        import time
        
        # Ensure uploads dir exists
        os.makedirs("uploads", exist_ok=True)
        
        # Generate unique filename to prevent overwrite
        # Use basename to avoid directory traversal, but keep original characters (e.g. Chinese)
        # We do NOT quote here, so the file on disk matches the decoded URL path.
        safe_filename = os.path.basename(file.filename)
        safe_name = f"{int(time.time())}_{safe_filename}"
        file_path = os.path.join("uploads", safe_name)
        
        with open(file_path, "wb") as f:
            f.write(contents)
            
        # Construct URL
        # Priority: Env Var > Request Host
        custom_base = os.getenv("PIC_TOOL_BASE_URL")
        if custom_base:
            base_url = custom_base.rstrip('/')
        else:
            base_url = str(request.base_url).rstrip('/')
            
        # URL encode the filename part so browsers can request it safely
        url_safe_name = quote(safe_name)
        url = f"{base_url}/pic_tool_bed/{url_safe_name}"
        
        return JSONResponse({"success": True, "url": url})
        
    elif type == 's3':
        if not all([bucket, access_key, secret_key]):
             return JSONResponse({"success": False, "error": "Missing S3 credentials"}, status_code=400)
        
        result = upload_to_s3(
            contents, file.filename, file.content_type, 
            endpoint, region, bucket, access_key, secret_key, path_prefix
        )
        return JSONResponse(result)
        
    elif type == 'custom':
        if not upload_url:
            return JSONResponse({"success": False, "error": "Missing upload URL"}, status_code=400)
            
        result = upload_custom_http(contents, file.filename, file.content_type, upload_url, token)
        return JSONResponse(result)
        
    return JSONResponse({"success": False, "error": "Invalid upload type"}, status_code=400)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8009)
