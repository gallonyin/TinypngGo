document.addEventListener('DOMContentLoaded', () => {
    // --- Translations ---
    const translations = {
        'en': {
            'title': 'TinypngGo',
            'subtitle': 'Smart PNG & JPEG compression + Resizing',
            'drag_drop': 'Drag & Drop your images here',
            'click_browse': 'or click to browse (PNG, JPG, JPEG)',
            'select_btn': 'Select Images',
            'settings_title': 'Compression Settings',
            'target_res': 'Target Resolution',
            'res_orig': 'Original',
            'res_custom': 'Custom',
            'ratio_free': 'Free Aspect',
            'ratio_square': '1:1 (Square)',
            'ratio_mobile': '9:16 (Mobile)',
            'max_size': 'Max File Size (Optional)',
            'max_size_desc': 'Leave empty for auto-optimization (best quality).',
            'compress_btn': 'Compress Image',
            'result_title': 'Result',
            'original_label': 'Original',
            'compressed_label': 'Compressed',
            'download_btn': 'Download Compressed Image',
            'upload_title': 'Upload to Cloud',
            'upload_type': 'Upload Type',
            'type_none': 'None',
            'type_local': 'Built-in Storage'
        },
        'zh': {
            'title': 'TinypngGo 图片压缩',
            'subtitle': '智能 PNG & JPEG 压缩 + 分辨率调整',
            'drag_drop': '拖拽图片到这里',
            'click_browse': '或点击选择文件 (PNG, JPG, JPEG)',
            'select_btn': '选择图片',
            'settings_title': '压缩设置',
            'target_res': '目标分辨率',
            'res_orig': '原图尺寸',
            'res_custom': '自定义',
            'ratio_free': '自由比例',
            'ratio_square': '1:1 (正方形)',
            'ratio_mobile': '9:16 (手机竖屏)',
            'max_size': '最大文件限制 (选填)',
            'max_size_desc': '留空则自动优化（最佳质量）。',
            'compress_btn': '开始压缩',
            'result_title': '处理结果',
            'original_label': '原图',
            'compressed_label': '压缩后',
            'download_btn': '下载压缩后的图片',
            'upload_title': '发布到云端',
            'upload_type': '上传方式',
            'type_none': '无 (仅本地)',
            'type_local': '内置图床'
        }
    };

    window.setLanguage = (lang) => {
        const t = translations[lang];
        if (!t) return;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (t[key]) el.textContent = t[key];
        });
    };

    // Default Language
    setLanguage('zh');

    // --- DOM Elements ---
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('fileInput');
    const fileListArea = document.getElementById('file-list-area');
    const fileList = document.getElementById('file-list');
    
    const settingsArea = document.getElementById('settings-area');
    const resultsArea = document.getElementById('results-area');
    const processBtn = document.getElementById('process-btn');
    
    // Inputs
    const widthInput = document.getElementById('width-input');
    const heightInput = document.getElementById('height-input');
    const maxKbInput = document.getElementById('max-kb-input');
    const radioButtons = document.getElementsByName('res-preset');
    const customResInputs = document.getElementById('custom-res-inputs');
    const aspectRatioSelect = document.getElementById('aspect-ratio');

    // Upload Config Elements
    const uploadConfigArea = document.getElementById('upload-config-area');
    const configS3 = document.getElementById('config-s3');
    const configCustom = document.getElementById('config-custom');
    const uploadRadios = document.getElementsByName('upload-type');
    
    // Upload Inputs
    const s3Endpoint = document.getElementById('s3-endpoint');
    const s3Region = document.getElementById('s3-region');
    const s3Bucket = document.getElementById('s3-bucket');
    const s3Ak = document.getElementById('s3-ak');
    const s3Sk = document.getElementById('s3-sk');
    const s3Prefix = document.getElementById('s3-prefix');
    const customUrl = document.getElementById('custom-url');
    const customToken = document.getElementById('custom-token');
    
    // Result Elements
    const resultsStream = document.getElementById('results-stream');

    // State
    let fileQueue = [];
    let currentFileIndex = -1; 

    // --- Drag & Drop ---
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFiles(e.target.files);
            fileInput.value = '';
        }
    });
    
    // --- Upload UI Logic ---
    uploadRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            const val = e.target.value;
            if (val === 's3') {
                configS3.classList.remove('d-none');
                configCustom.classList.add('d-none');
            } else if (val === 'custom') {
                configS3.classList.add('d-none');
                configCustom.classList.remove('d-none');
            } else {
                // local or none: hide configs
                configS3.classList.add('d-none');
                configCustom.classList.add('d-none');
            }
        });
    });

    function handleFiles(files) {
        let hasNew = false;
        Array.from(files).forEach(file => {
            if (file.type.match('image.*')) {
                file.status = 'pending'; 
                file.processedData = null; 
                file.uploadResult = null;
                fileQueue.push(file);
                hasNew = true;
            }
        });

        if (hasNew) {
            fileListArea.classList.remove('d-none');
            uploadConfigArea.classList.remove('d-none');
            renderFileList();
            // Don't auto select or scroll, just render list
        }
    }

    function renderFileList() {
        fileList.innerHTML = '';
        fileQueue.forEach((file, index) => {
            const item = document.createElement('div');
            item.className = `file-list-item ${index === currentFileIndex ? 'active' : ''}`;
            
            // Status Badge / Text
            let statusHtml = '';
            let statsText = formatBytes(file.size);

            if (file.status === 'processing' || file.status === 'uploading') {
                let txt = file.status === 'uploading' ? 'Uploading...' : '';
                statusHtml = `<div class="d-flex align-items-center gap-2"><span class="small text-muted">${txt}</span><div class="spinner-border spinner-border-sm text-primary" role="status"></div></div>`;
            } else if (file.status === 'success' && file.processedData) {
                const savedBytes = file.size - file.processedData.size;
                const savedPercent = Math.round((savedBytes / file.size) * 100);
                const colorClass = savedPercent > 0 ? 'text-success' : 'text-warning';
                statsText += ` ➜ <span class="${colorClass}">${formatBytes(file.processedData.size)} (-${savedPercent}%)</span>`;
                
                let icon = '✓';
                if (file.uploadResult) {
                     icon += ' ☁';
                }
                statusHtml = `<span class="badge status-success">${icon}</span>`;
            } else if (file.status === 'error') {
                statusHtml = `<span class="badge status-error">!</span>`;
            }

            // Action Buttons
            let actionHtml = '';
            // Only Delete in list now, actions are in result stream
            actionHtml += `<div class="delete-btn" onclick="removeFile(event, ${index})">&times;</div>`;

            item.innerHTML = `
                <div class="file-list-info">
                    <div class="file-name" title="${file.name}">${file.name}</div>
                    <div class="file-stats">${statsText}</div>
                </div>
                <div>${statusHtml}</div>
                <div class="file-actions">${actionHtml}</div>
            `;
            
            item.onclick = (e) => {
                if (!e.target.closest('.file-actions')) {
                    // Maybe scroll to result card?
                    const card = document.getElementById(`result-card-${index}`);
                    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            };
            fileList.appendChild(item);
        });
        
        if (fileQueue.length === 0) {
            fileListArea.classList.add('d-none');
            settingsArea.classList.add('d-none');
            uploadConfigArea.classList.add('d-none');
            resultsStream.innerHTML = '';
            resultsStream.classList.add('d-none');
            currentFileIndex = -1;
        }
        
        // Always settings area visible if files exist
        if (fileQueue.length > 0) {
            settingsArea.classList.remove('d-none');
        }
    }

    window.removeFile = (e, index) => {
        e.stopPropagation();
        fileQueue.splice(index, 1);
        renderFileList();
        renderResultStream();
    };

    function renderResultStream() {
        resultsStream.innerHTML = '';
        let hasResults = false;
        
        const lang = document.querySelector('h1').textContent.includes('TinypngGo 图片') ? 'zh' : 'en';
        const t = translations[lang];

        fileQueue.forEach((file, index) => {
            if (file.status === 'success' && file.processedData) {
                hasResults = true;
                
                const originalUrl = URL.createObjectURL(file);
                
                // Card HTML
                const card = document.createElement('div');
                card.id = `result-card-${index}`;
                card.className = 'card shadow-sm mb-4';
                
                const savedBytes = file.size - file.processedData.size;
                const savedPercent = Math.round((savedBytes / file.size) * 100);
                
                // Upload Result HTML
                let uploadHtml = '';
                if (file.uploadResult) {
                    let urlVal = file.uploadResult.url || 'No URL found';
                    let rawBtn = '';
                    if (file.uploadResult.raw) {
                         // We store raw data in a data attribute or separate hidden div?
                         // Let's just stringify for a simple alert for now or toggle
                         const rawStr = encodeURIComponent(JSON.stringify(file.uploadResult.raw, null, 2));
                         rawBtn = `<button class="btn btn-outline-secondary btn-sm" onclick="alert(decodeURIComponent('${rawStr}'))">Raw</button>`;
                    }
                    
                    uploadHtml = `
                    <div class="mt-3 p-2 bg-light rounded border">
                        <label class="small fw-bold text-muted mb-1">Cloud URL:</label>
                        <div class="input-group input-group-sm">
                            <input type="text" class="form-control" value="${urlVal}" readonly>
                            <button class="btn btn-outline-secondary" type="button" onclick="navigator.clipboard.writeText('${urlVal}')">Copy</button>
                            <a href="${urlVal}" target="_blank" class="btn btn-outline-primary ${!file.uploadResult.url ? 'disabled':''}">Open</a>
                            ${rawBtn}
                        </div>
                    </div>`;
                }

                card.innerHTML = `
                <div class="card-header bg-white d-flex justify-content-between align-items-center">
                    <h5 class="mb-0 text-truncate" style="max-width: 70%;">${file.name}</h5>
                    <span class="badge ${savedPercent > 0 ? 'bg-success' : 'bg-warning text-dark'}">Saved ${savedPercent}% (${formatBytes(savedBytes)})</span>
                </div>
                <div class="card-body">
                    <div class="row">
                        <div class="col-md-6 text-center border-end">
                            <h6>${t.original_label}</h6>
                            <div class="img-preview-container mb-2">
                                <img src="${originalUrl}" class="img-fluid rounded" alt="Original">
                            </div>
                            <p class="text-muted small">${formatBytes(file.size)}</p>
                        </div>
                        <div class="col-md-6 text-center">
                            <h6>${t.compressed_label}</h6>
                            <div class="img-preview-container mb-2">
                                <img src="${file.processedData.url}" class="img-fluid rounded" alt="Compressed">
                            </div>
                            <p class="text-muted small">${formatBytes(file.processedData.size)} | ${file.processedData.width} x ${file.processedData.height}</p>
                        </div>
                    </div>
                    ${uploadHtml}
                    <div class="d-grid gap-2 mt-3">
                        <a href="${file.processedData.url}" download="min_${file.name}" class="btn btn-primary">${t.download_btn}</a>
                    </div>
                </div>
                `;
                resultsStream.appendChild(card);
            }
        });

        if (hasResults) {
            resultsStream.classList.remove('d-none');
        } else {
            resultsStream.classList.add('d-none');
        }
    }

    // selectFile is no longer needed for preview, but we might use it to scroll?
    // Let's remove the old selectFile logic and just use renderResultStream triggered by process.
    function selectFile(index) {
        // No-op or scroll to
        currentFileIndex = index;
        renderFileList();
    }

    // ... (Resolution Logic) ...
    radioButtons.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.value === 'custom') {
                customResInputs.classList.remove('d-none');
            } else {
                customResInputs.classList.add('d-none');
            }
        });
    });

    widthInput.addEventListener('input', () => calculateDimension('width'));
    heightInput.addEventListener('input', () => calculateDimension('height'));
    aspectRatioSelect.addEventListener('change', () => calculateDimension('ratio'));

    function calculateDimension(source) {
        const ratioType = aspectRatioSelect.value;
        if (ratioType === 'free') return;

        let r = 0;
        if (ratioType === '16:9') r = 16/9;
        if (ratioType === '16:10') r = 16/10;
        if (ratioType === '4:3') r = 4/3;
        if (ratioType === '1:1') r = 1;
        if (ratioType === '9:16') r = 9/16;

        if (source === 'width' && widthInput.value) {
            heightInput.value = Math.round(widthInput.value / r);
        } else if (source === 'height' && heightInput.value) {
            widthInput.value = Math.round(heightInput.value * r);
        } else if (source === 'ratio') {
            if (widthInput.value) calculateDimension('width');
            else if (heightInput.value) calculateDimension('height');
        }
    }

    // --- Process Image (Batch) ---
    processBtn.addEventListener('click', async () => {
        if (fileQueue.length === 0) return;

        // Capture settings
        let targetW = '';
        let targetH = '';
        const preset = document.querySelector('input[name="res-preset"]:checked').value;
        const maxKb = maxKbInput.value;

        if (preset === '720p') targetW = 1280;
        else if (preset === '1k') targetW = 1920; 
        else if (preset === '2k') targetW = 2560;
        else if (preset === 'custom') {
            if (widthInput.value) targetW = widthInput.value;
            if (heightInput.value) targetH = heightInput.value;
        }
        
        // Capture Upload Settings
        const uploadType = document.querySelector('input[name="upload-type"]:checked').value;
        const uploadData = { type: uploadType };
        if (uploadType === 's3') {
            uploadData.endpoint = s3Endpoint.value;
            uploadData.region = s3Region.value;
            uploadData.bucket = s3Bucket.value;
            uploadData.access_key = s3Ak.value;
            uploadData.secret_key = s3Sk.value;
            uploadData.path_prefix = s3Prefix.value;
        } else if (uploadType === 'custom') {
            uploadData.upload_url = customUrl.value;
            uploadData.token = customToken.value;
        }

        processBtn.disabled = true;
        const lang = document.querySelector('h1').textContent.includes('TinypngGo 图片') ? 'zh' : 'en';
        const baseBtnText = translations[lang]['compress_btn'];

        const total = fileQueue.length;
        
        for (let i = 0; i < total; i++) {
            const file = fileQueue[i];
            
            // Step 1: Compress
            processBtn.textContent = `${lang === 'zh' ? '处理中' : 'Processing'} ${i + 1}/${total}...`;
            file.status = 'processing';
            renderFileList(); 

            const formData = new FormData();
            formData.append('file', file);
            if (targetW) formData.append('width', targetW);
            if (targetH) formData.append('height', targetH);
            if (maxKb) formData.append('max_kb', maxKb);

            try {
                // Use APP_ROOT for sub-path support
                const apiBase = window.APP_ROOT || '';
                const response = await fetch(`${apiBase}/api/process`, {
                    method: 'POST',
                    body: formData
                });

                if (!response.ok) throw new Error('Compression failed');

                const blob = await response.blob();
                const url = URL.createObjectURL(blob);
                
                const img = await new Promise((resolve) => {
                    const tmpImg = new Image();
                    tmpImg.onload = () => resolve(tmpImg);
                    tmpImg.src = url;
                });

                file.processedData = {
                    url: url,
                    blob: blob, // Store blob for upload
                    size: blob.size,
                    width: img.width,
                    height: img.height
                };
                file.status = 'success';
                
                // Step 2: Upload (if enabled)
                if (uploadType !== 'none') {
                    file.status = 'uploading';
                    renderFileList();
                    
                    const uploadForm = new FormData();
                    uploadForm.append('file', blob, `min_${file.name}`);
                    
                    for (const key in uploadData) {
                        if (uploadData[key]) uploadForm.append(key, uploadData[key]);
                    }
                    
                    const uploadResp = await fetch(`${window.APP_ROOT || ''}/api/upload`, {
                        method: 'POST',
                        body: uploadForm
                    });
                    
                    const uploadJson = await uploadResp.json();
                    
                    if (uploadJson.success) {
                         file.status = 'success'; 
                         file.uploadResult = {
                             url: uploadJson.url || uploadJson.extracted_url,
                             raw: uploadJson.json || uploadJson
                         };
                    } else {
                         console.error("Upload failed", uploadJson);
                         file.uploadResult = {
                             url: null,
                             raw: uploadJson
                         };
                    }
                }

            } catch (err) {
                console.error(err);
                file.status = 'error';
            }
            
            // Update List Item
            renderFileList();
            renderResultStream();
        }

        processBtn.disabled = false;
        processBtn.textContent = baseBtnText;
    });

    function formatBytes(bytes, decimals = 2) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    }
});