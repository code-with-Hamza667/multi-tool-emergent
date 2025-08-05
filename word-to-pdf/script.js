const uploadArea = document.getElementById('upload-area');
const input = document.getElementById('file-input');
const convertBtn = document.getElementById('convertBtn');
const preview = document.getElementById('preview');
const previewContent = document.getElementById('preview-content');
const output = document.getElementById('output');

// Check if required libraries are loaded
function checkLibraries() {
  const missing = [];
  
  if (typeof mammoth === 'undefined') {
    missing.push('mammoth.js');
  }
  
  if (typeof html2canvas === 'undefined') {
    missing.push('html2canvas');
  }
  
  if (typeof window.jspdf === 'undefined') {
    missing.push('jsPDF');
  }
  
  if (missing.length > 0) {
    console.error('Missing libraries:', missing);
    alert(`Some required libraries failed to load: ${missing.join(', ')}. Please refresh the page and try again.`);
    return false;
  }
  
  return true;
}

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
  convertToPDF();
});

function handleFiles(files) {
  if (files.length > 0) {
    const file = files[0];
    console.log('File selected:', file.name, file.type);
    
    if (file.name.endsWith('.docx')) {
      console.log('Valid DOCX file');
      
      // Check libraries before proceeding
      if (!checkLibraries()) {
        return;
      }
      
      uploadArea.querySelector('p').innerHTML = `📁 Selected: ${file.name}<br>Click "Convert to PDF" to process`;
      convertBtn.style.display = 'block';
      loadWordDocument(file);
    } else if (file.name.endsWith('.doc')) {
      console.log('DOC file detected - not supported');
      alert('Sorry, .doc files are not supported. Please convert your file to .docx format first. You can do this by opening the file in Microsoft Word and saving it as .docx.');
      uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop Word files here<br>or click to upload`;
      convertBtn.style.display = 'none';
    } else {
      alert('Please select a valid Word file (.docx only). .doc files are not supported.');
      uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop Word files here<br>or click to upload`;
      convertBtn.style.display = 'none';
    }
  }
}

function loadWordDocument(file) {
  const reader = new FileReader();
  
  reader.onload = function(event) {
    const arrayBuffer = event.target.result;
    
    // Check if mammoth is available
    if (typeof mammoth === 'undefined') {
      alert('Word processing library not loaded. Please refresh the page and try again.');
      return;
    }
    
    mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
      .then(function(result) {
        console.log('Word content loaded:', result.value);
        
        // Clean up the HTML content
        let cleanHtml = result.value;
        
        // Remove any empty paragraphs
        cleanHtml = cleanHtml.replace(/<p>\s*<\/p>/g, '');
        
        // Ensure we have some content
        if (!cleanHtml.trim()) {
          cleanHtml = '<p>No content found in the document.</p>';
        }
        
        previewContent.innerHTML = cleanHtml;
        preview.style.display = 'block';
        uploadArea.querySelector('p').innerHTML = `📄 Document loaded successfully<br>Click "Convert to PDF" to process`;
        
        // Store the content for conversion
        window.wordContent = cleanHtml;
        window.fileName = file.name;
        
        console.log('Final HTML content:', cleanHtml);
      })
      .catch(function(err) {
        console.error('Error loading Word file:', err);
        alert("Failed to load Word file. Please make sure it's a valid .docx file and try again.");
        uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop Word files here<br>or click to upload`;
        convertBtn.style.display = 'none';
      });
  };
  
  reader.readAsArrayBuffer(file);
}

function convertToPDF() {
  if (!window.wordContent) {
    alert("Please upload a Word document first.");
    return;
  }

  // Check if required libraries are available
  if (typeof html2canvas === 'undefined') {
    alert('Canvas conversion library not loaded. Please refresh the page and try again.');
    return;
  }
  
  if (typeof window.jspdf === 'undefined') {
    alert('PDF generation library not loaded. Please refresh the page and try again.');
    return;
  }

  // Show loading state
  convertBtn.disabled = true;
  convertBtn.textContent = 'Converting...';
  uploadArea.querySelector('p').innerHTML = `🔄 Converting document to PDF...`;

  // Create a temporary container for PDF generation
  const tempContainer = document.createElement('div');
  tempContainer.style.position = 'absolute';
  tempContainer.style.left = '-9999px';
  tempContainer.style.top = '0';
  tempContainer.style.width = '800px';
  tempContainer.style.backgroundColor = 'white';
  tempContainer.style.padding = '40px';
  tempContainer.style.fontFamily = 'Times New Roman, Georgia, serif';
  tempContainer.style.fontSize = '16px';
  tempContainer.style.lineHeight = '1.8';
  tempContainer.style.color = '#333';
  tempContainer.innerHTML = window.wordContent;
  
  document.body.appendChild(tempContainer);

  // Convert to canvas first, then to PDF
  html2canvas(tempContainer, {
    scale: 2,
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#ffffff',
    width: tempContainer.offsetWidth,
    height: tempContainer.offsetHeight,
    logging: false
  }).then((canvas) => {
    // Remove the temporary container
    document.body.removeChild(tempContainer);
    
    // Convert canvas to PDF using jsPDF
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    const imgData = canvas.toDataURL('image/png');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    // Calculate image dimensions to fit the page
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    // Add image to PDF
    pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    
    // Store the PDF for download
    window.generatedPDF = pdf;
    
    output.style.display = 'block';
    convertBtn.disabled = false;
    convertBtn.textContent = 'Convert to PDF';
    uploadArea.querySelector('p').innerHTML = `✅ Conversion complete!<br>Click to upload another document`;
    
    console.log('PDF generated successfully');
  }).catch((error) => {
    // Remove the temporary container on error
    if (document.body.contains(tempContainer)) {
      document.body.removeChild(tempContainer);
    }
    
    console.error('Error converting to PDF:', error);
    alert("Error converting document to PDF. Please try again.");
    convertBtn.disabled = false;
    convertBtn.textContent = 'Convert to PDF';
    uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop Word files here<br>or click to upload`;
  });
}

// Global function for download
function downloadPDF() {
  if (window.generatedPDF) {
    const fileName = (window.fileName || 'converted').replace('.docx', '.pdf');
    window.generatedPDF.save(fileName);
  } else {
    alert("No PDF available to download. Please convert a document first.");
  }
}

// Make function globally available
window.downloadPDF = downloadPDF;

// Check libraries on page load
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(() => {
    if (!checkLibraries()) {
      console.log('Some libraries may not have loaded properly. The tool may not work correctly.');
    }
  }, 2000); // Wait 2 seconds for libraries to load
});
