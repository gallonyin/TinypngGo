# TinypngGo

<div align="center">

![Python Version](https://img.shields.io/badge/python-3.12+-blue.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

轻量级、自托管的图片压缩工具，支持分辨率控制和云存储集成。

[English](./README.md) | [简体中文](./README_CN.md)

</div>

## 功能特性

- **智能压缩**
  - JPEG 质量优化（自适应二分查找）
  - PNG 色深递减（256→128→64→32→16）
  - 强制目标文件大小（最大 KB 限制）

- **分辨率控制**
  - 预设：720P、1K、2K 或保持原图
  - 自定义尺寸，支持纵横比锁定
  - 纵横比预设：16:9、16:10、4:3、1:1、9:16

- **云存储集成**
  - 内置本地存储
  - S3 兼容存储（AWS、MinIO 等）
  - 自定义 HTTP 端点上传（支持 Token 认证）

- **用户体验**
  - 拖拽上传文件
  - 实时压缩前后对比
  - 批量处理支持
  - 双语界面（中文/英文）
  - 响应式设计

## 快速开始

### 方式一：直接运行

```bash
# 安装依赖
pip install -r requirements.txt

# 启动服务
python -m uvicorn app.main:app --host 0.0.0.0 --port 8009

# 打开浏览器
# 访问 http://localhost:8009
```

### 方式二：Docker 部署

```bash
# 构建镜像
docker build -t tinypnggo .

# 运行容器
docker run -d -p 8009:8009 --name tinypnggo tinypnggo

# 或使用提供的脚本（需自定义配置）
./run_pic_tool.sh
```

## 配置说明

在项目根目录创建 `.env` 文件（参考 `.env.example`）：

```bash
# 可选：反向代理自定义根路径
PIC_TOOL_ROOT_PATH=/image-tool

# 可选：本地上传自定义基础 URL
PIC_TOOL_BASE_URL=https://yourdomain.com
```

## 使用方法

1. **上传图片**：拖拽或点击选择 JPEG/PNG 图片
2. **设置压缩参数**：
   - 选择分辨率预设或输入自定义尺寸
   - 可选设置最大文件大小（KB）
3. **配置上传方式**（可选）：
   - 本地：使用内置存储（路径 `/pic_tool_bed`）
   - S3：输入端点、区域、桶名称和凭证
   - 自定义：输入 HTTP 上传 URL 和可选 Token
4. **处理**：点击「开始处理」进行压缩和上传
5. **下载**：下载压缩后的图片或复制云端 URL

## 技术栈

- **后端**：FastAPI（Python 3.12+）
- **图片处理**：Pillow (PIL)
- **前端**：Bootstrap 5 + 原生 JavaScript
- **云存储**：boto3（S3）、requests（HTTP）

## API 接口

### `POST /api/process`
压缩和调整图片大小。

**参数**：
- `file`：图片文件（multipart/form-data）
- `width`：目标宽度（可选）
- `height`：目标高度（可选）
- `max_kb`：最大文件大小（KB，可选）

**响应**：压缩后的图片二进制数据

### `POST /api/upload`
上传处理后的图片到云存储。

**参数**：
- `file`：图片文件
- `type`：`local` | `s3` | `custom`
- S3 参数：`endpoint`、`region`、`bucket`、`access_key`、`secret_key`、`path_prefix`
- 自定义参数：`upload_url`、`token`

**响应**：`{"success": true, "url": "https://..."}`

## 项目结构

```
TinypngGo/
├── app/
│   ├── main.py              # FastAPI 应用主入口
│   ├── utils/
│   │   ├── image_processor.py  # 图片压缩逻辑
│   │   └── uploader.py         # 云上传处理器
│   ├── static/              # CSS/JS 静态文件
│   └── templates/           # HTML 模板
├── uploads/                 # 本地存储目录
├── requirements.txt         # Python 依赖
├── Dockerfile               # Docker 构建配置
└── README.md
```

## 许可协议

本项目采用 MIT 许可协议 - 详见 [LICENSE](LICENSE) 文件。

## 贡献指南

欢迎贡献！请随时提交 Pull Request。

## 致谢

- 灵感来源：[TinyPNG](https://tinypng.com/)
- 框架支持：[FastAPI](https://fastapi.tiangolo.com/)
- 图片处理：[Pillow](https://python-pillow.org/)
