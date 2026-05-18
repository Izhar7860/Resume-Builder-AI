export function downloadPdf(options){
  // options: { sourceEl, fileName }
  const { sourceEl, fileName='resume.pdf' } = options || {};
  if(!sourceEl) throw new Error('Missing sourceEl for PDF export');
  if(typeof window.html2pdf !== 'function') throw new Error('html2pdf.js not loaded');

  const opt = {
    margin: [10, 10, 10, 10],
    filename: fileName,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'] },
  };

  return window.html2pdf().set(opt).from(sourceEl).save();
}

