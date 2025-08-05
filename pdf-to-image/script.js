const uploadArea = document.getElementById('upload-area');
const input = document.getElementById('file-input');
const output = document.getElementById('output');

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

function handleFiles(files) {
  if (files.length > 0) {
    const file = files[0];
    console.log('File selected:', file.name, file.type);
    
    if (file.type === 'application/pdf') {
      console.log('Valid PDF file');
      uploadArea.querySelector('p').innerHTML = `📁 Selected: ${file.name}<br>Processing PDF...`;
      handleFile(file);
    } else {
      alert('Please select a valid PDF file.');
    }
  }
}

async function handleFile(file) {
  if (!file || file.type !== "application/pdf") {
    alert("Please select a valid PDF file.");
    return;
  }

  const reader = new FileReader();

  reader.onload = async function () {
    try {
      const typedArray = new Uint8Array(reader.result);
      const pdf = await pdfjsLib.getDocument({ data: typedArray }).promise;

      output.innerHTML = "";
      uploadArea.querySelector('p').innerHTML = `📄 Processing ${pdf.numPages} pages...`;

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2 });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport }).promise;

        output.appendChild(canvas);

        const link = document.createElement("a");
        link.textContent = "Download Page " + pageNum;
        link.href = canvas.toDataURL("image/png");
        link.download = `page-${pageNum}.png`;
        link.className = "btn btn-success";
        link.style.display = "inline-block";
        link.style.margin = "10px";
        output.appendChild(link);
      }

      uploadArea.querySelector('p').innerHTML = `✅ Converted ${pdf.numPages} pages<br>Click to upload another PDF`;
    } catch (error) {
      console.error('PDF processing error:', error);
      alert('Error processing PDF. Please try again.');
      uploadArea.querySelector('p').innerHTML = `📤 Drag & Drop PDF files here<br>or click to upload`;
    }
  };

  reader.readAsArrayBuffer(file);
}
