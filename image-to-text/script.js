const uploadArea = document.getElementById('upload-area');
const input = document.getElementById('file-input');
const extractBtn = document.getElementById('extractBtn');
const output = document.getElementById('output');
const result = document.getElementById('result');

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

// Extract button click handler
extractBtn.addEventListener('click', function() {
  extractText();
});

function handleFiles(files) {
  if (files.length > 0) {
    const file = files[0];
    console.log('File selected:', file.name, file.type);
    
    if (file.type.startsWith('image/')) {
      console.log('Valid image file');
      extractBtn.style.display = 'block';
      uploadArea.querySelector('p').innerHTML = `📁 Selected: ${file.name}<br>Click "Extract Text" to process`;
    } else {
      alert('Please select a valid image file.');
    }
  }
}

function extractText() {
  console.log('Extracting text');
  const file = input.files[0];
  
  if (!file) {
    alert("Please select an image first.");
    return;
  }

  // Show loading state
  result.textContent = "Processing image... Please wait.";
  output.style.display = 'block';
  extractBtn.disabled = true;
  extractBtn.textContent = 'Processing...';

  // Check if Tesseract is available
  if (typeof Tesseract === 'undefined') {
    result.textContent = "Error: OCR library not loaded. Please refresh the page.";
    extractBtn.disabled = false;
    extractBtn.textContent = 'Extract Text';
    return;
  }

  Tesseract.recognize(
    file,
    'eng',
    {
      logger: function(m) {
        console.log('OCR Progress:', m);
        if (m.status === 'recognizing text') {
          result.textContent = `Processing... ${Math.round(m.progress * 100)}%`;
        }
      }
    }
  ).then(function({ data: { text } }) {
    console.log('OCR completed');
    result.textContent = text || "No text found in the image.";
    extractBtn.disabled = false;
    extractBtn.textContent = 'Extract Text';
  }).catch(function(err) {
    console.error('OCR error:', err);
    result.textContent = "Error: " + err.message;
    extractBtn.disabled = false;
    extractBtn.textContent = 'Extract Text';
  });
}

// Global functions for onclick handlers
function copyText() {
  const resultText = document.getElementById('result').textContent;
  if (resultText && resultText !== "Processing image... Please wait." && !resultText.startsWith("Processing...")) {
    navigator.clipboard.writeText(resultText).then(function() {
      alert("Text copied to clipboard!");
    }).catch(function(err) {
      console.error('Copy failed:', err);
      alert("Failed to copy text. Please select and copy manually.");
    });
  } else {
    alert("No text available to copy.");
  }
}

function saveAsText() {
  const text = document.getElementById('result').textContent;
  if (text && text !== "Processing image... Please wait." && !text.startsWith("Processing...")) {
    const blob = new Blob([text], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'ocr-result.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  } else {
    alert("No text available to save.");
  }
}

// Make functions globally available
window.copyText = copyText;
window.saveAsText = saveAsText;
