import { Injectable } from '@nestjs/common';
import { buffer } from 'node:stream/consumers';
import PDFDocument from 'pdfkit';

import type { Command, PaymentReceipt } from '../../../domain/ticket.js';

import { TicketRenderer } from '../../../domain/ports/ticket.renderer.js';

// 80 mm wide, like a thermal receipt printer roll
const WIDTH = 226;
const MARGIN = 12;
const LINE_HEIGHT = 14;
const CONTENT_WIDTH = WIDTH - 2 * MARGIN;
const PRICE_WIDTH = 60;

// Fixed receipt layout; legal details such as VAT and address are not included.
@Injectable()
export class PdfkitTicketRenderer extends TicketRenderer {
  render(command: Command): Promise<Buffer> {
    const lineCount = command.items.reduce(
      (count, item) => count + 1 + item.customizations.length,
      0,
    );
    const height = 2 * MARGIN + LINE_HEIGHT * (lineCount + 9);
    const doc = new PDFDocument({ margin: MARGIN, size: [WIDTH, height] });
    const pdf = buffer(doc);

    doc.font('Helvetica-Bold').fontSize(14).text('Makido', { align: 'center' });
    doc
      .font('Helvetica')
      .fontSize(9)
      .text(`Commande ${command.shortReference}`, { align: 'center' })
      .text(`Référence ${command.reference}`, { align: 'center' })
      .text(new Date(command.createdAtUtc).toLocaleString('fr-FR'), {
        align: 'center',
      })
      .moveDown();

    let total = 0;
    for (const { name, quantity, unitPrice, customizations } of command.items) {
      total += quantity * unitPrice;
      doc.font('Helvetica').fontSize(9);
      row(doc, `${quantity} x ${name}`, euros(quantity * unitPrice));
      doc.font('Helvetica').fontSize(8);
      for (const customization of customizations) {
        row(
          doc,
          `  ${customization.groupName}: ${customization.quantity} x ${customization.optionName}`,
          '',
        );
      }
    }

    doc.moveDown(0.5).font('Helvetica-Bold');
    row(doc, 'TOTAL', euros(total));
    doc.end();

    return pdf;
  }

  renderPaymentReceipt(receipt: PaymentReceipt): Promise<Buffer> {
    const height = 190;
    const doc = new PDFDocument({ margin: MARGIN, size: [WIDTH, height] });
    const pdf = buffer(doc);
    const date = new Date(receipt.paidAt).toLocaleString('fr-FR');
    const amount =
      receipt.currency === 'eur'
        ? euros(receipt.amount)
        : `${(receipt.amount / 100).toFixed(2)} ${receipt.currency.toUpperCase()}`;

    doc.font('Helvetica-Bold').fontSize(14).text('Makido', { align: 'center' });
    doc
      .font('Helvetica')
      .fontSize(9)
      .text('Reçu de paiement', { align: 'center' })
      .text(`Commande ${receipt.commandId}`, { align: 'center' })
      .text(date, { align: 'center' })
      .moveDown();
    doc.font('Helvetica-Bold').fontSize(10);
    row(doc, 'MONTANT', amount);
    doc.font('Helvetica').fontSize(8);
    row(doc, 'Paiement', receipt.paymentId);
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
