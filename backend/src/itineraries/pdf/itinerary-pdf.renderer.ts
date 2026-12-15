// ITN-28. Draws a PdfModel (see itinerary-pdf.model.ts) as an A4 PDF with pdfkit.
import PDFDocument from 'pdfkit';
import { printable, type PdfModel } from './itinerary-pdf.model.js';

const MARGIN = 50;
const MUTED = '#555555';
const LINE = '#cccccc';

/** Draws the PDF and resolves with the file bytes. `compress: false` is only used in tests, to read the text. */
export function renderItineraryPdf(
  model: PdfModel,
  options: { compress?: boolean } = {},
): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: MARGIN,
      bufferPages: true, // so the page numbers can be added at the end
      compress: options.compress ?? true,
      info: { Title: printable(model.title), Author: 'Travel Platform' },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const width = doc.page.width - MARGIN * 2;
    const bottom = () => doc.page.height - MARGIN - 20;
    /** Starts a new page when fewer than `needed` points are left, so a heading is never alone at the bottom. */
    const keepTogether = (needed: number) => {
      if (doc.y + needed > bottom()) doc.addPage();
    };
    const rule = () => {
      doc
        .moveTo(MARGIN, doc.y)
        .lineTo(MARGIN + width, doc.y)
        .strokeColor(LINE)
        .lineWidth(0.5)
        .stroke();
      doc.moveDown(0.4);
    };
    // Every helper gives the x position back to the left margin, so the next line never drifts to the right.
    const muted = (text: string, size = 10, indent = 0) => {
      doc
        .font('Helvetica')
        .fontSize(size)
        .fillColor(MUTED)
        .text(printable(text), MARGIN + indent, doc.y, {
          width: width - indent,
        });
      doc.x = MARGIN;
    };
    const body = (text: string, size = 11, indent = 0) => {
      doc
        .font('Helvetica')
        .fontSize(size)
        .fillColor('#000000')
        .text(printable(text), MARGIN + indent, doc.y, {
          width: width - indent,
        });
      doc.x = MARGIN;
    };

    // ---- title block
    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor('#000000')
      .text(printable(model.title), { width });
    doc.moveDown(0.3);
    muted(
      `${model.dateLine}  |  Countries: ${model.countries}  |  ${model.visibility}`,
    );
    if (model.description) {
      doc.moveDown(0.4);
      body(model.description);
    }
    doc.moveDown(0.3);
    muted(model.generatedLine, 9);
    doc.moveDown(0.8);

    // ---- budget
    keepTogether(150);
    doc.font('Helvetica-Bold').fontSize(14).fillColor('#000000').text('Budget');
    rule();
    doc.font('Helvetica-Bold').fontSize(12).text(`Total: ${model.total}`);
    doc.moveDown(0.3);
    model.categories.forEach((c) => body(`${c.label}: ${c.amount}`, 11, 12));
    if (model.cityGroups.length > 0) {
      doc.moveDown(0.5);
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#000000')
        .text('By city');
      model.cityGroups.forEach((g) => body(g, 11, 12));
    }
    if (model.rateLine) {
      doc.moveDown(0.4);
      muted(model.rateLine, 9);
    }
    model.unconverted.forEach((u) => muted(u, 9));
    doc.moveDown(1);

    // ---- days
    if (model.days.length === 0) {
      body('This itinerary has no days yet.');
    }
    model.days.forEach((day) => {
      keepTogether(90);
      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .fillColor('#000000')
        .text(printable(day.heading), MARGIN, doc.y, { width });
      muted(`${day.dateLine}${day.title ? `  |  ${day.title}` : ''}`);
      rule();
      if (day.notes) {
        body(day.notes, 10);
        doc.moveDown(0.4);
      }
      if (day.activities.length > 0) {
        doc
          .font('Helvetica-Bold')
          .fontSize(11)
          .fillColor('#000000')
          .text('Activities');
        day.activities.forEach((a) => {
          keepTogether(40);
          body(`- ${a.line}`, 11, 12);
          if (a.description) muted(a.description, 9.5, 24);
          if (a.photos > 0)
            muted(
              `${a.photos} photo${a.photos === 1 ? '' : 's'} in the app`,
              9,
              24,
            );
        });
        doc.moveDown(0.3);
      }
      if (day.budget.length > 0) {
        doc
          .font('Helvetica-Bold')
          .fontSize(11)
          .fillColor('#000000')
          .text('Budget entries');
        day.budget.forEach((b) => body(`- ${b}`, 11, 12));
        doc.moveDown(0.3);
      }
      if (day.transport.length > 0) {
        doc
          .font('Helvetica-Bold')
          .fontSize(11)
          .fillColor('#000000')
          .text('Transport between cities');
        day.transport.forEach((t) => body(`- ${t}`, 11, 12));
        doc.moveDown(0.3);
      }
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#000000')
        .text(`Day total: ${day.total}`);
      doc.moveDown(1);
    });

    // ---- page numbers (written below the bottom margin, so the margin is lowered while drawing them)
    const range = doc.bufferedPageRange();
    for (let i = range.start; i < range.start + range.count; i++) {
      doc.switchToPage(i);
      const saved = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(MUTED)
        .text(
          `Page ${i - range.start + 1} of ${range.count}`,
          MARGIN,
          doc.page.height - 35,
          {
            width,
            align: 'center',
            lineBreak: false,
          },
        );
      doc.page.margins.bottom = saved;
    }
    doc.end();
  });
}
