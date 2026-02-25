import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PDFHeaderOptions {
  companyName: string;
  companyLogo?: string;
  moduleName: string;
  reportTitle: string;
  reportSubtitle?: string;
}

export interface PDFTableColumn {
  header: string;
  dataKey: string;
}

export class PDFGenerator {
  private doc: jsPDF;
  private pageHeight: number;
  private pageWidth: number;
  private margin: number;
  private headerHeight: number;
  private footerHeight: number;
  private companyName: string;
  private moduleName: string;
  private reportTitle: string;

  constructor(options: PDFHeaderOptions) {
    this.doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.margin = 15;
    this.headerHeight = 40;
    this.footerHeight = 15;
    this.companyName = options.companyName;
    this.moduleName = options.moduleName;
    this.reportTitle = options.reportTitle;

    this.addHeader(options);
  }

  private addHeader(options: PDFHeaderOptions): void {
    this.doc.setFillColor(41, 98, 255);
    this.doc.rect(0, 0, this.pageWidth, this.headerHeight, 'F');

    try {
      this.doc.addImage('/picture1.jpg', 'JPEG', this.margin, 8, 25, 25);
    } catch (error) {
      console.log('Logo not available');
    }

    this.doc.setTextColor(255, 255, 255);
    this.doc.setFontSize(20);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(options.companyName, this.margin + 30, 15);

    this.doc.setFontSize(14);
    this.doc.setFont('helvetica', 'normal');
    this.doc.text(options.moduleName, this.margin + 30, 23);

    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.text(options.reportTitle, this.margin + 30, 31);

    if (options.reportSubtitle) {
      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'normal');
      this.doc.text(options.reportSubtitle, this.margin + 30, 37);
    }

    this.doc.setTextColor(0, 0, 0);
  }

  private addFooter(pageNumber: number): void {
    const currentDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    this.doc.setFontSize(8);
    this.doc.setTextColor(128, 128, 128);

    this.doc.line(
      this.margin,
      this.pageHeight - this.footerHeight + 2,
      this.pageWidth - this.margin,
      this.pageHeight - this.footerHeight + 2
    );

    this.doc.text(
      `Generated: ${currentDate}`,
      this.margin,
      this.pageHeight - this.footerHeight + 7
    );

    this.doc.text(
      `Page ${pageNumber}`,
      this.pageWidth - this.margin - 15,
      this.pageHeight - this.footerHeight + 7
    );

    this.doc.setFontSize(7);
    this.doc.text(
      `${this.companyName} - ${this.moduleName}`,
      this.pageWidth / 2,
      this.pageHeight - this.footerHeight + 7,
      { align: 'center' }
    );

    this.doc.setTextColor(0, 0, 0);
  }

  public addSection(title: string, yPosition: number): number {
    const startY = yPosition || this.headerHeight + 10;

    this.doc.setFillColor(240, 240, 240);
    this.doc.rect(this.margin, startY, this.pageWidth - 2 * this.margin, 8, 'F');

    this.doc.setFontSize(12);
    this.doc.setFont('helvetica', 'bold');
    this.doc.setTextColor(0, 0, 0);
    this.doc.text(title, this.margin + 3, startY + 5.5);

    return startY + 10;
  }

  public addKeyValuePairs(
    data: Array<{ label: string; value: string | number }>,
    startY: number
  ): number {
    let currentY = startY;

    data.forEach((item, index) => {
      if (currentY > this.pageHeight - this.footerHeight - 20) {
        this.finalizePage();
        this.addNewPage();
        currentY = this.headerHeight + 10;
      }

      this.doc.setFontSize(10);
      this.doc.setFont('helvetica', 'bold');
      this.doc.text(`${item.label}:`, this.margin, currentY);

      this.doc.setFont('helvetica', 'normal');
      const valueText = String(item.value);
      const maxWidth = this.pageWidth - 2 * this.margin - 50;
      const splitValue = this.doc.splitTextToSize(valueText, maxWidth);
      this.doc.text(splitValue, this.margin + 50, currentY);

      currentY += splitValue.length * 5 + 2;
    });

    return currentY + 5;
  }

  public addTable(
    columns: PDFTableColumn[],
    data: any[],
    startY?: number
  ): number {
    const tableStartY = startY || this.headerHeight + 10;

    autoTable(this.doc, {
      startY: tableStartY,
      head: [columns.map((col) => col.header)],
      body: data.map((row) => columns.map((col) => row[col.dataKey] || '')),
      theme: 'grid',
      headStyles: {
        fillColor: [41, 98, 255],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 10,
      },
      bodyStyles: {
        fontSize: 9,
        textColor: [0, 0, 0],
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245],
      },
      margin: { left: this.margin, right: this.margin },
      didDrawPage: (data) => {
        this.addFooter(this.doc.getNumberOfPages());
      },
    });

    return (this.doc as any).lastAutoTable.finalY + 10;
  }

  public addParagraph(text: string, startY: number): number {
    let currentY = startY;

    if (currentY > this.pageHeight - this.footerHeight - 20) {
      this.finalizePage();
      this.addNewPage();
      currentY = this.headerHeight + 10;
    }

    this.doc.setFontSize(10);
    this.doc.setFont('helvetica', 'normal');

    const maxWidth = this.pageWidth - 2 * this.margin;
    const splitText = this.doc.splitTextToSize(text, maxWidth);

    splitText.forEach((line: string) => {
      if (currentY > this.pageHeight - this.footerHeight - 10) {
        this.finalizePage();
        this.addNewPage();
        currentY = this.headerHeight + 10;
      }
      this.doc.text(line, this.margin, currentY);
      currentY += 5;
    });

    return currentY + 5;
  }

  public addStatusBadge(
    label: string,
    status: string,
    x: number,
    y: number,
    colorMap?: Record<string, { bg: number[]; text: number[] }>
  ): void {
    const defaultColorMap: Record<string, { bg: number[]; text: number[] }> = {
      open: { bg: [254, 243, 199], text: [146, 64, 14] },
      completed: { bg: [209, 250, 229], text: [6, 78, 59] },
      closed: { bg: [229, 231, 235], text: [31, 41, 55] },
      critical: { bg: [254, 226, 226], text: [127, 29, 29] },
      high: { bg: [254, 243, 199], text: [146, 64, 14] },
      medium: { bg: [254, 249, 195], text: [120, 53, 15] },
      low: { bg: [219, 234, 254], text: [30, 58, 138] },
    };

    const colors = colorMap?.[status.toLowerCase()] || defaultColorMap[status.toLowerCase()] || { bg: [229, 231, 235], text: [31, 41, 55] };

    this.doc.setFontSize(9);
    this.doc.setFont('helvetica', 'bold');
    const textWidth = this.doc.getTextWidth(status.toUpperCase());
    const padding = 4;
    const badgeWidth = textWidth + padding * 2;
    const badgeHeight = 6;

    this.doc.setFillColor(...colors.bg);
    this.doc.roundedRect(x, y - badgeHeight + 1, badgeWidth, badgeHeight, 1, 1, 'F');

    this.doc.setTextColor(...colors.text);
    this.doc.text(status.toUpperCase(), x + padding, y - 1);
    this.doc.setTextColor(0, 0, 0);
  }

  private finalizePage(): void {
    this.addFooter(this.doc.getNumberOfPages());
  }

  private addNewPage(): void {
    this.doc.addPage();
    this.addHeader({
      companyName: this.companyName,
      moduleName: this.moduleName,
      reportTitle: this.reportTitle,
    });
  }

  public save(filename: string): void {
    this.finalizePage();
    this.doc.save(filename);
  }

  public getBlob(): Blob {
    this.finalizePage();
    return this.doc.output('blob');
  }

  public getDataUrl(): string {
    this.finalizePage();
    return this.doc.output('dataurlstring');
  }
}

export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return 'N/A';
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
