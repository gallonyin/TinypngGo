import io
from PIL import Image, ImageOps

def process_image(file_bytes: bytes, filename: str, target_width: int = None, target_height: int = None, max_kb: int = None) -> tuple[bytes, str, str]:
    """
    Process image: Resize -> Compress -> Return bytes.
    Returns: (processed_image_bytes, mime_type, filename)
    """
    img = Image.open(io.BytesIO(file_bytes))
    
    # Handle EXIF orientation
    img = ImageOps.exif_transpose(img)

    # Convert RGBA to RGB if saving as JPEG, unless we want to keep PNG
    # Determine format based on filename or original format
    fmt = img.format if img.format else 'PNG'
    mime_type = Image.MIME.get(fmt, "image/png")
    
    # If original filename has extension, try to respect it
    ext = filename.split('.')[-1].lower() if '.' in filename else ''
    if ext in ['jpg', 'jpeg']:
        fmt = 'JPEG'
        mime_type = "image/jpeg"
        if img.mode in ('RGBA', 'P'):
            img = img.convert('RGB')
    elif ext == 'png':
        fmt = 'PNG'
        mime_type = "image/png"
    
    # 1. Resize
    if target_width or target_height:
        current_w, current_h = img.size
        
        if target_width and target_height:
            new_w, new_h = target_width, target_height
        elif target_width:
            # Calculate height maintaining aspect ratio
            ratio = target_width / current_w
            new_w = target_width
            new_h = int(current_h * ratio)
        elif target_height:
            # Calculate width maintaining aspect ratio
            ratio = target_height / current_h
            new_h = target_height
            new_w = int(current_w * ratio)
            
        img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
    
    output_buffer = io.BytesIO()

    # 2. Compression Logic
    if fmt == 'JPEG':
        # JPEG Compression
        quality = 85
        if max_kb:
            # Iterative compression to meet size target
            # Binary search or simple step down
            min_q = 5
            max_q = 95
            
            # First try with default high quality
            img.save(output_buffer, format='JPEG', quality=quality, optimize=True)
            size_kb = output_buffer.tell() / 1024
            
            if size_kb > max_kb:
                # Need to compress more
                while max_q - min_q > 1:
                    mid_q = (min_q + max_q) // 2
                    output_buffer.seek(0)
                    output_buffer.truncate(0)
                    img.save(output_buffer, format='JPEG', quality=mid_q, optimize=True)
                    size_kb = output_buffer.tell() / 1024
                    
                    if size_kb > max_kb:
                        max_q = mid_q # Too big, go lower
                    else:
                        min_q = mid_q # Fits, try to go higher for quality
                
                # Final save with the best found quality (min_q is the safe lower bound that worked, or close to it)
                # Actually in binary search for "max valid", we want the highest Q that is <= max_kb.
                # If even min_q (5) is too big, we just return that.
                output_buffer.seek(0)
                output_buffer.truncate(0)
                # Use min_q as the safe "fits" value (or close enough)
                final_q = min_q 
                img.save(output_buffer, format='JPEG', quality=final_q, optimize=True)

        else:
            # Default TinyPNG-like behavior for JPEG: Good balance
            img.save(output_buffer, format='JPEG', quality=85, optimize=True, progressive=True)

    elif fmt == 'PNG':
        # PNG Compression
        # TinyPNG behavior: Quantize to 256 colors (P mode)
        
        # Helper to compress PNG
        def compress_png(image, colors):
            buf = io.BytesIO()
            # If RGBA, we want to try to preserve alpha via quantization
            if image.mode == 'RGBA':
                 q_img = image.quantize(colors=colors, method=Image.Quantize.MAXCOVERAGE)
            else:
                 q_img = image.quantize(colors=colors)
            q_img.save(buf, format='PNG', optimize=True)
            return buf

        if max_kb:
            # Iterative color reduction for PNG to meet size
            color_steps = [256, 128, 64, 32, 16]
            found = False
            
            for colors in color_steps:
                output_buffer = compress_png(img, colors)
                size_kb = output_buffer.tell() / 1024
                if size_kb <= max_kb:
                    found = True
                    break
            
            # If even 16 colors is too big, stick with 16 (or original 256? usually lower is better if they asked for small size)
            if not found:
                # Just use the smallest we tried
                pass 
        else:
            # Standard optimization
            output_buffer = compress_png(img, 256)

    else:
        # Fallback
        img.save(output_buffer, format=fmt)

    return output_buffer.getvalue(), mime_type, filename
