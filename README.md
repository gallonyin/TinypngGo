# TinypngGo

<div align="center">

![Python Version](https://img.shields.io/badge/python-3.12+-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

A lightweight, self-hosted image compression tool with resolution control and cloud storage integration.

[English](./README.md) | [简体中文](./README_CN.md)

</div>

## Features

- **Smart Compression**
  - JPEG quality optimization (adaptive binary search)
  - PNG color depth reduction (256→128→64→32→16)
  - Target file size enforcement (max KB limit)

- **Resolution Control**
  - Presets: 720P, 1K, 2K, or keep original
  - Custom dimensions with aspect ratio lock
  - Aspect ratio presets: 16:9, 16:10, 4:3, 1:1, 9:16

- **Cloud Storage Integration**
  - Built-in local storage
  - S3-compatible storage (AWS, MinIO, etc.)
  - Custom HTTP endpoint upload with token auth

- **User Experience**
  - Drag & drop file upload
  - Real-time before/after comparison
  - Batch processing support
  - Bilingual UI (English/Chinese)
  - Responsive design

## Quick Start

### Method 1: Direct Run

```bash
# Install dependencies
pip install -r requirements.txt

# Run the server
python -m uvicorn app.main:app --host 0.0.0.0 --port 8009

# Open browser
# Visit http://localhost:8009
```

### Method 2: Docker Deployment

```bash
# Build image
docker build -t tinypnggo .

# Run container
docker run -d -p 8009:8009 --name tinypnggo tinypnggo

# Or use the provided script (requires customization)
./run_pic_tool.sh
```

## Configuration

Create a `.env` file in the project root (see `.env.example`):

```bash
# Optional: Custom root path for reverse proxy
PIC_TOOL_ROOT_PATH=/image-tool

# Optional: Custom base URL for local uploads
PIC_TOOL_BASE_URL=https://yourdomain.com
```

## Usage

1. **Upload Images**: Drag & drop or click to select JPEG/PNG images
2. **Set Compression**:
   - Choose resolution preset or enter custom dimensions
   - Optionally set max file size (KB)
3. **Configure Upload** (optional):
   - Local: Built-in storage at `/pic_tool_bed`
   - S3: Enter endpoint, region, bucket, and credentials
   - Custom: Enter HTTP upload URL and optional token
4. **Process**: Click "Start Processing" to compress and upload
5. **Download**: Download compressed images or copy cloud URLs

## Tech Stack

- **Backend**: FastAPI (Python 3.12+)
- **Image Processing**: Pillow (PIL)
- **Frontend**: Bootstrap 5 + Vanilla JavaScript
- **Cloud Storage**: boto3 (S3), requests (HTTP)

## API Endpoints

### `POST /api/process`
Compress and resize image.

**Parameters**:
- `file`: Image file (multipart/form-data)
- `width`: Target width (optional)
- `height`: Target height (optional)
- `max_kb`: Max file size in KB (optional)

**Response**: Compressed image binary

### `POST /api/upload`
Upload processed image to cloud storage.

**Parameters**:
- `file`: Image file
- `type`: `local` | `s3` | `custom`
- S3 params: `endpoint`, `region`, `bucket`, `access_key`, `secret_key`, `path_prefix`
- Custom params: `upload_url`, `token`

**Response**: `{"success": true, "url": "https://..."}`

## Project Structure

```
TinypngGo/
├── app/
│   ├── main.py              # FastAPI application
│   ├── utils/
│   │   ├── image_processor.py  # Image compression logic
│   │   └── uploader.py         # Cloud upload handlers
│   ├── static/              # CSS/JS files
│   └── templates/           # HTML templates
├── uploads/                 # Local storage directory
├── requirements.txt         # Python dependencies
├── Dockerfile               # Docker build config
└── README.md
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Acknowledgments

- Inspired by [TinyPNG](https://tinypng.com/)
- Built with [FastAPI](https://fastapi.tiangolo.com/)
- Image processing powered by [Pillow](https://python-pillow.org/)
