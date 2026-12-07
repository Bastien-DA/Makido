import { Injectable } from '@nestjs/common';
import { buffer } from 'node:stream/consumers';
import PDFDocument from 'pdfkit';

import type { Order } from '../../../domain/ticket.js';

import { TicketRenderer } from '../../../domain/ports/ticket.renderer.js';

// 80 mm wide, like a thermal receipt printer roll
const WIDTH = 226;
const MARGIN = 12;
const LINE_HEIGHT = 14;
const CONTENT_WIDTH = WIDTH - 2 * MARGIN;
const PRICE_WIDTH = 60;

// ponytail: fixed layout for the generic order, no legal mentions (VAT,
// address...): redo it once the MS Commande contract and the content are known
@Injectable()
export class PdfkitTicketRenderer extends TicketRenderer {
  render(order: Order): Promise<Buffer> {
    // Header, total and margins around the lines. A label long enough to wrap
    // pushes the end onto a second page
    const height = 2 * MARGIN + LINE_HEIGHT * (order.lines.length + 7);
    const doc = new PDFDocument({ margin: MARGIN, size: [WIDTH, height] });
    const pdf = buffer(doc);

    doc.font('Helvetica-Bold').fontSize(14).text('Makido', { align: 'center' });
    doc
      .font('Helvetica')
      .fontSize(9)
      .text(`Commande ${order.orderId}`, { align: 'center' })
      .text(new Date().toLocaleString('fr-FR'), { align: 'center' })
      .moveDown();

    let total = 0;
    for (const { label, quantity, unitPrice } of order.lines) {
      total += quantity * unitPrice;
      row(doc, `${quantity} x ${label}`, euros(quantity * unitPrice));
    }

    doc.moveDown(0.5).font('Helvetica-Bold');
    row(doc, 'TOTAL', euros(total));
    doc.end();

    return pdf;
  }
}

/** Label on the left, price on the right, on the same line */
function row(doc: PDFKit.PDFDocument, label: string, price: string): void {
  const top = doc.y;
  doc.text(label, MARGIN, top, { width: CONTENT_WIDTH - PRICE_WIDTH });
  const bottom = doc.y;
  doc.text(price, MARGIN, top, { align: 'right', width: CONTENT_WIDTH });
  doc.y = Math.max(bottom, doc.y);
}

// Not Intl: it puts a narrow no-break space before €, a character missing from
// the PDF standard fonts
function euros(cents: number): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`;
}
