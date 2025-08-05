const uploadArea = document.getElementById('upload-area');
const input = document.getElementById('file-input');
const formatSelect = document.getElementById('formatSelect');
const convertBtn = document.getElementById('convertBtn');
const preview = document.getElementById('preview');
const originalPreview = document.getElementById('originalPreview');
const output = document.getElementById('output');
const convertedPreview = document.getElementById('convertedPreview');

uploadArea.addEventListener('click', () => input.click());

uploadArea.addEventListener('dragover', e => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', e => {
  e.preventDefault();
  // Only remove the class if we're leaving the upload area entirely
  if (!uploadArea.contains(e.relatedTarget)) {
    uploadArea.classList.remove('dragover');
  }
});

uploadArea.addEventListener('drop', e => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  handleFiles(e.dataTransfer.files);
});

input.addEventListener('change', () => handleFiles(input.files));

// Convert button click handler
convertBtn.addEventListener('click', () => {
  convertFormat();
});

function handleFiles(files) {
  if (files.length > 0) {
    const file = files[0];
    console.log('File selected:', file.name, file.type);
    
    if (file.type.startsWith('image/')) {
      console.log('Valid image file');
      uploadArea.querySelector('p').innerHTML = `📁 Selected: ${file.name}<br>Click "Convert Format" to process`;
      convertBtn.style.display = 'block';
      showOriginalPreview(file);
    } else {
      alert('Please select a valid image file (JPG, PNG, or WebP).');
      uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop images here<br>or click to upload`;
      convertBtn.style.display = 'none';
    }
  }
}

function showOriginalPreview(file) {
  const reader = new FileReader();
  
  reader.onload = function(event) {
    originalPreview.src = event.target.result;
    preview.style.display = 'block';
    
    // Store the file for conversion
    window.selectedFile = file;
    window.originalImageData = event.target.result;
    
    uploadArea.querySelector('p').innerHTML = `📄 Image loaded successfully<br>Click "Convert Format" to process`;
  };
  
  reader.readAsDataURL(file);
}

function convertFormat() {
  if (!window.selectedFile) {
    alert("Please upload an image first.");
    return;
  }

  // Show loading state
  convertBtn.disabled = true;
  convertBtn.textContent = 'Converting...';
  uploadArea.querySelector('p').innerHTML = `🔄 Converting image format...`;

  const format = formatSelect.value;
  const img = new Image();
  
  img.onload = function() {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    // Determine output format and quality
    let mimeType, quality, extension;
    
    switch(format) {
      case 'png':
        mimeType = 'image/png';
        quality = 1.0;
        extension = 'png';
        break;
      case 'jpg':
        mimeType = 'image/jpeg';
        quality = 0.9;
        extension = 'jpg';
        break;
      case 'webp':
        mimeType = 'image/webp';
        quality = 0.9;
        extension = 'webp';
        break;
      default:
        mimeType = 'image/png';
        quality = 1.0;
        extension = 'png';
    }

    try {
      const dataUrl = canvas.toDataURL(mimeType, quality);
      convertedPreview.src = dataUrl;
      output.style.display = 'block';

      // Store the converted data for download
      window.convertedImageData = dataUrl;
      window.convertedExtension = extension;
      window.originalFileName = window.selectedFile.name;

      convertBtn.disabled = false;
      convertBtn.textContent = 'Convert Format';
      uploadArea.querySelector('p').innerHTML = `✅ Conversion complete!<br>Click to upload another image`;
      
      console.log('Image converted successfully to', format);
    } catch (error) {
      console.error('Error converting image:', error);
      alert("Error converting image. The selected format might not be supported by your browser.");
      convertBtn.disabled = false;
      convertBtn.textContent = 'Convert Format';
      uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop images here<br>or click to upload`;
    }
  };
  
  img.onerror = function() {
    console.error('Error loading image for conversion');
    alert("Error loading image for conversion. Please try again.");
    convertBtn.disabled = false;
    convertBtn.textContent = 'Convert Format';
    uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop images here<br>or click to upload`;
  };
  
  img.src = window.originalImageData;
}

// Global function for download
function downloadImage() {
  if (window.convertedImageData) {
    const link = document.createElement('a');
    link.href = window.convertedImageData;
    
    // Create filename with original name and new extension
    const originalName = window.originalFileName || 'converted';
    const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
    const newFileName = `${nameWithoutExt}.${window.convertedExtension}`;
    
    link.download = newFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } else {
    alert("No converted image available to download. Please convert an image first.");
  }
}

// Make function globally available
window.downloadImage = downloadImage;
