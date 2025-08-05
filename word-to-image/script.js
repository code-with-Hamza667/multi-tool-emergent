const uploadArea = document.getElementById('upload-area');
const input = document.getElementById('file-input');
const convertBtn = document.getElementById('convertBtn');
const docPreview = document.getElementById('docPreview');
const previewContent = document.getElementById('preview-content');
const output = document.getElementById('output');
const resultImg = document.getElementById('resultImg');
const downloadLink = document.getElementById('downloadLink');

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
  convertToImage();
});

function handleFiles(files) {
  if (files.length > 0) {
    const file = files[0];
    console.log('File selected:', file.name, file.type);
    
    if (file.name.endsWith('.docx')) {
      console.log('Valid DOCX file');
      uploadArea.querySelector('p').innerHTML = `📁 Selected: ${file.name}<br>Click "Convert to Image" to process`;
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
    
    mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
      .then(function(result) {
        console.log('Raw Word content:', result.value);
        
        // Clean up the HTML content
        let cleanHtml = result.value;
        
        // Remove any empty paragraphs
        cleanHtml = cleanHtml.replace(/<p>\s*<\/p>/g, '');
        
        // Ensure we have some content
        if (!cleanHtml.trim()) {
          cleanHtml = '<p>No content found in the document.</p>';
        }
        
        previewContent.innerHTML = cleanHtml;
        docPreview.style.display = 'block';
        uploadArea.querySelector('p').innerHTML = `📄 Document loaded successfully<br>Click "Convert to Image" to process`;
        
        // Log the final content
        console.log('Final HTML content:', cleanHtml);
        console.log('Preview content length:', previewContent.innerHTML.length);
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

function convertToImage() {
  if (!previewContent.innerHTML.trim()) {
    alert("Please upload a Word document first.");
    return;
  }

  // Show loading state
  convertBtn.disabled = true;
  convertBtn.textContent = 'Converting...';
  uploadArea.querySelector('p').innerHTML = `🔄 Converting document to image...`;

  // Wait a bit for the content to be fully rendered
  setTimeout(() => {
    // Create a temporary container for better canvas rendering
    const tempContainer = document.createElement('div');
    tempContainer.style.position = 'absolute';
    tempContainer.style.left = '-9999px';
    tempContainer.style.top = '0';
    tempContainer.style.width = '800px'; // Fixed width for consistent rendering
    tempContainer.style.backgroundColor = 'white';
    tempContainer.style.padding = '40px';
    tempContainer.style.fontFamily = 'Times New Roman, Georgia, serif';
    tempContainer.style.fontSize = '16px';
    tempContainer.style.lineHeight = '1.8';
    tempContainer.style.color = '#333';
    tempContainer.style.border = '1px solid #ccc';
    tempContainer.innerHTML = previewContent.innerHTML;
    
    document.body.appendChild(tempContainer);

    console.log('Temporary container created with content:', tempContainer.innerHTML);

    html2canvas(tempContainer, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      width: tempContainer.offsetWidth,
      height: tempContainer.offsetHeight,
      logging: true, // Enable logging for debugging
      onclone: function(clonedDoc) {
        // Ensure the cloned element has the same styling
        const clonedElement = clonedDoc.querySelector('div');
        if (clonedElement) {
          clonedElement.style.width = '800px';
          clonedElement.style.backgroundColor = 'white';
          clonedElement.style.padding = '40px';
          clonedElement.style.fontFamily = 'Times New Roman, Georgia, serif';
          clonedElement.style.fontSize = '16px';
          clonedElement.style.lineHeight = '1.8';
          clonedElement.style.color = '#333';
          clonedElement.style.border = '1px solid #ccc';
        }
        console.log('Cloned element:', clonedElement);
      }
    }).then((canvas) => {
      // Remove the temporary container
      document.body.removeChild(tempContainer);
      
      console.log('Canvas created successfully:', canvas.width, 'x', canvas.height);
      
      resultImg.innerHTML = "";
      resultImg.appendChild(canvas);
      output.style.display = 'block';

      const imgData = canvas.toDataURL("image/png");
      downloadLink.href = imgData;
      downloadLink.download = "word-to-image.png";
      downloadLink.textContent = "📥 Download Image";
      downloadLink.style.display = "inline-block";

      convertBtn.disabled = false;
      convertBtn.textContent = 'Convert to Image';
      uploadArea.querySelector('p').innerHTML = `✅ Conversion complete!<br>Click to upload another document`;
    }).catch((error) => {
      // Remove the temporary container on error
      if (document.body.contains(tempContainer)) {
        document.body.removeChild(tempContainer);
      }
      
      console.error('Error converting to image:', error);
      
      // Try fallback method
      tryFallbackConversion();
    });
  }, 1000); // Wait 1 second for content to render
}

function tryFallbackConversion() {
  console.log('Trying fallback conversion method...');
  
  // Create a simple canvas with text
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  // Set canvas size
  canvas.width = 800 * 2; // 2x scale
  canvas.height = 600 * 2;
  
  // Fill background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Add text
  ctx.fillStyle = '#333333';
  ctx.font = '32px Times New Roman';
  ctx.textAlign = 'left';
  
  const text = previewContent.textContent || 'No content available';
  const lines = text.split('\n').slice(0, 20); // Limit to 20 lines
  
  let y = 80;
  lines.forEach(line => {
    if (line.trim()) {
      ctx.fillText(line.trim(), 80, y);
      y += 40;
    }
  });
  
  resultImg.innerHTML = "";
  resultImg.appendChild(canvas);
  output.style.display = 'block';

  const imgData = canvas.toDataURL("image/png");
  downloadLink.href = imgData;
  downloadLink.download = "word-to-image.png";
  downloadLink.textContent = "📥 Download Image (Fallback)";
  downloadLink.style.display = "inline-block";

  convertBtn.disabled = false;
  convertBtn.textContent = 'Convert to Image';
  uploadArea.querySelector('p').innerHTML = `✅ Conversion complete (fallback)!<br>Click to upload another document`;
}
