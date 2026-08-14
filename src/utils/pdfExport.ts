import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface PDFExportOptions {
  filename?: string;
  margin?: number;
  quality?: number;
  orientation?: 'portrait' | 'landscape';
}

/**
 * Capture un élément DOM avec html2canvas et l'exporte en document PDF avec jsPDF.
 */
export async function exportElementToPDF(
  elementIdOrElement: string | HTMLElement,
  options: PDFExportOptions = {}
): Promise<void> {
  const element =
    typeof elementIdOrElement === 'string'
      ? document.getElementById(elementIdOrElement)
      : elementIdOrElement;

  if (!element) {
    throw new Error(`Élément introuvable pour l'exportation PDF.`);
  }

  const filename = options.filename || 'bulletin_de_notes.pdf';
  const margin = options.margin !== undefined ? options.margin : 8; // en mm
  const quality = options.quality || 0.98;
  const orientation = options.orientation || 'portrait';

  // Configuration html2canvas optimisée pour un rendu net et fidèle
  const canvas = await html2canvas(element, {
    scale: 2, // Résolution 2x pour une netteté d'impression optimale
    useCORS: true,
    logging: false,
    backgroundColor: '#ffffff',
    windowWidth: 1100
  });

  const imgData = canvas.toDataURL('image/jpeg', quality);

  // Dimensions de la page A4 en millimètres
  const pdfWidth = orientation === 'portrait' ? 210 : 297;
  const pdfHeight = orientation === 'portrait' ? 297 : 210;

  const printableWidth = pdfWidth - margin * 2;
  const printableHeight = pdfHeight - margin * 2;

  // Calcul du ratio hauteur/largeur de l'image
  const imgHeight = (canvas.height * printableWidth) / canvas.width;

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  let heightLeft = imgHeight;
  let positionY = margin;

  // Si le contenu tient sur une seule page ou dépasse légèrement
  if (imgHeight <= printableHeight) {
    pdf.addImage(imgData, 'JPEG', margin, margin, printableWidth, imgHeight, undefined, 'FAST');
  } else {
    // Gestion multi-pages
    let currentPage = 1;
    while (heightLeft > 0) {
      if (currentPage > 1) {
        pdf.addPage();
      }
      
      const sourceYOffset = (currentPage - 1) * printableHeight;
      pdf.addImage(
        imgData,
        'JPEG',
        margin,
        positionY - sourceYOffset,
        printableWidth,
        imgHeight,
        undefined,
        'FAST'
      );

      heightLeft -= printableHeight;
      currentPage++;
    }
  }

  pdf.save(filename);
}
