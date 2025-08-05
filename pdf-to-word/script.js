const uploadArea = document.getElementById('upload-area');
const input = document.getElementById('file-input');
const convertBtn = document.getElementById('convertBtn');
const preview = document.getElementById('preview');
const previewContent = document.getElementById('preview-content');
const output = document.getElementById('output');
const resultContent = document.getElementById('result-content');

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
  convertToWord();
});

function handleFiles(files) {
  if (files.length > 0) {
    const file = files[0];
    console.log('File selected:', file.name, file.type);
    
    if (file.type === 'application/pdf') {
      console.log('Valid PDF file');
      uploadArea.querySelector('p').innerHTML = `📁 Selected: ${file.name}<br>Click "Convert to Word" to process`;
      convertBtn.style.display = 'block';
      loadPdfDocument(file);
    } else {
      alert('Please select a valid PDF file.');
      uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop PDF files here<br>or click to upload`;
      convertBtn.style.display = 'none';
    }
  }
}

function loadPdfDocument(file) {
  const reader = new FileReader();
  
  reader.onload = function(event) {
    const typedArray = new Uint8Array(event.target.result);
    
    // Load the PDF using PDF.js
    pdfjsLib.getDocument({ data: typedArray }).promise
      .then(function(pdf) {
        console.log('PDF loaded successfully, pages:', pdf.numPages);
        
        // Show preview of first page
        showPdfPreview(pdf, 1);
        
        // Store PDF for conversion
        window.currentPdf = pdf;
        window.currentFileName = file.name;
        
        uploadArea.querySelector('p').innerHTML = `📄 PDF loaded (${pdf.numPages} pages)<br>Click "Convert to Word" to process`;
      })
      .catch(function(error) {
        console.error('Error loading PDF:', error);
        alert("Failed to load PDF file. Please try again.");
        uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop PDF files here<br>or click to upload`;
        convertBtn.style.display = 'none';
      });
  };
  
  reader.readAsArrayBuffer(file);
}

function showPdfPreview(pdf, pageNum) {
  pdf.getPage(pageNum).then(function(page) {
    const viewport = page.getViewport({ scale: 0.5 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport
    };

    page.render(renderContext).promise.then(function() {
      previewContent.innerHTML = '';
      previewContent.appendChild(canvas);
      preview.style.display = 'block';
    });
  });
}

function convertToWord() {
  if (!window.currentPdf) {
    alert("Please upload a PDF first.");
    return;
  }

  // Show loading state
  convertBtn.disabled = true;
  convertBtn.textContent = 'Converting...';
  uploadArea.querySelector('p').innerHTML = `🔄 Converting PDF to Word...`;

  const pdf = window.currentPdf;
  const totalPages = pdf.numPages;
  let extractedText = '';
  let processedPages = 0;

  // Process all pages
  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    pdf.getPage(pageNum).then(function(page) {
      page.getTextContent().then(function(textContent) {
        let pageText = '';
        for (let item of textContent.items) {
          pageText += item.str + ' ';
        }
        
        extractedText += `\n\n--- Page ${pageNum} ---\n\n${pageText}\n`;
        processedPages++;
        
        // Update progress
        uploadArea.querySelector('p').innerHTML = `🔄 Converting... ${processedPages}/${totalPages} pages`;
        
        // When all pages are processed
        if (processedPages === totalPages) {
          finalizeConversion(extractedText);
        }
      }).catch(function(error) {
        console.error('Error extracting text from page', pageNum, ':', error);
        processedPages++;
        
        if (processedPages === totalPages) {
          finalizeConversion(extractedText || 'No text could be extracted from the PDF.');
        }
      });
    });
  }
}

function finalizeConversion(text) {
  // Clean up the text
  let cleanText = text.trim();
  
  // Remove excessive whitespace
  cleanText = cleanText.replace(/\s+/g, ' ');
  
  // Format the text for Word
  const wordContent = formatForWord(cleanText);
  
  // Display the result
  resultContent.innerHTML = `<pre>${wordContent}</pre>`;
  output.style.display = 'block';
  
  // Store the content for download
  window.convertedContent = wordContent;
  
  convertBtn.disabled = false;
  convertBtn.textContent = 'Convert to Word';
  uploadArea.querySelector('p').innerHTML = `✅ Conversion complete!<br>Click to upload another PDF`;
}

function formatForWord(text) {
  // Basic formatting for Word document
  let formatted = text;
  
  // Add some basic Word formatting
  formatted = formatted.replace(/--- Page (\d+) ---/g, '\n\n=== Page $1 ===\n\n');
  
  // Add document header
  const header = `PDF to Word Conversion\nGenerated on: ${new Date().toLocaleString()}\n\n`;
  
  return header + formatted;
}

// Global functions for onclick handlers
function copyText() {
  const text = window.convertedContent || resultContent.textContent;
  if (text) {
    navigator.clipboard.writeText(text).then(function() {
      alert("Text copied to clipboard!");
    }).catch(function(err) {
      console.error('Copy failed:', err);
      alert("Failed to copy text. Please select and copy manually.");
    });
  } else {
    alert("No text available to copy.");
  }
}

function downloadWord() {
  const text = window.convertedContent || resultContent.textContent;
  if (text) {
    // Create a simple Word-like document using HTML
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Converted PDF</title>
        <style>
          body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; margin: 1in; }
          h1 { font-size: 16pt; font-weight: bold; margin-bottom: 12pt; }
          .page-break { page-break-before: always; }
        </style>
      </head>
      <body>
        <h1>PDF to Word Conversion</h1>
        <p><strong>Generated on:</strong> ${new Date().toLocaleString()}</p>
        <hr>
        <div>${text.replace(/\n/g, '<br>')}</div>
      </body>
      </html>
    `;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = (window.currentFileName || 'converted').replace('.pdf', '.html');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  } else {
    alert("No content available to download.");
  }
}

// Make functions globally available
window.copyText = copyText;
window.downloadWord = downloadWord;
