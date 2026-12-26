export interface PdfReportTotals {
  plannedKm: number;
  executedKm: number;
  plannedMin: number;
  executedMin: number;
  completed: number;
  total: number;
  adherence: number;
}

export interface PdfReportDayRow {
  key: string;
  label: string;
  plannedKm: number;
  executedKm: number;
  plannedMin: number;
  executedMin: number;
}

export interface PdfReportSession {
  id: string;
  actualDistanceKm: number;
  actualDuration: string;
  averagePaceMinKm: number;
  finishedAt: string;
}

export interface PdfReportTraining {
  id: string;
  name?: string;
  type?: string;
  date: string;
  plannedDistanceKm?: number;
  distanceKm?: number;
  distance?: number;
  expectedDistance?: number;
  actualDistanceKm?: number;
  executedDistanceKm?: number;
  plannedDuration?: string;
  durationMinutes?: number;
  actualDuration?: string;
  executedDuration?: string;
  duration?: number | string;
  status?: string;
  sessions?: PdfReportSession[];
}

type PdfColor = {
  r: number;
  g: number;
  b: number;
};

const COLORS = {
  background: { r: 0.988, g: 0.984, b: 0.976 },
  white: { r: 1, g: 1, b: 1 },
  stone900: { r: 0.122, g: 0.161, b: 0.216 },
  stone700: { r: 0.263, g: 0.294, b: 0.333 },
  stone500: { r: 0.443, g: 0.463, b: 0.486 },
  stone400: { r: 0.627, g: 0.643, b: 0.659 },
  stone300: { r: 0.831, g: 0.835, b: 0.831 },
  stone200: { r: 0.89, g: 0.886, b: 0.871 },
  stone100: { r: 0.945, g: 0.937, b: 0.922 },
  rose700: { r: 0.745, g: 0.047, b: 0.263 },
};

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 38;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function escapePdfLiteral(raw: string): string {
  const ascii = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7E]/g, ' ');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function formatNumber(value: number, decimals = 1): string {
  return Number.isFinite(value) ? value.toFixed(decimals) : '0';
}

function formatDate(raw: string): string {
  const match = String(raw ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? 'Data indisponivel' : date.toLocaleDateString('pt-BR');
}

function formatDuration(value: number | string | undefined): string {
  if (value === undefined || value === null || value === '') return '-';

  if (typeof value === 'number') {
    return Number.isFinite(value) ? `${Math.round(value)} min` : '-';
  }

  const match = /^(?:(\d+)\.)?(\d{1,2}):(\d{2}):(\d{2})(?:\.(\d+))?$/.exec(value);

  if (match) {
    const [, days = '0', hours, minutes] = match;
    return `${Number(days) * 1440 + Number(hours) * 60 + Number(minutes)} min`;
  }

  return value;
}

function resolvePlannedKm(item: PdfReportTraining): number {
  const value = item.plannedDistanceKm ?? item.distanceKm ?? item.distance ?? item.expectedDistance ?? 0;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function resolveExecutedKm(item: PdfReportTraining): number {
  const value = item.executedDistanceKm ?? item.actualDistanceKm ?? 0;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function resolvePlannedDuration(item: PdfReportTraining): string {
  return formatDuration(item.plannedDuration ?? item.durationMinutes ?? item.duration);
}

function resolveExecutedDuration(item: PdfReportTraining): string {
  return formatDuration(item.executedDuration ?? item.actualDuration);
}

function colorFill(color: PdfColor): string {
  return `${color.r} ${color.g} ${color.b} rg`;
}

function colorStroke(color: PdfColor): string {
  return `${color.r} ${color.g} ${color.b} RG`;
}

class PdfPage {
  private commands: string[] = [];

  fillRect(x: number, y: number, width: number, height: number, color: PdfColor): void {
    this.commands.push(`${colorFill(color)} ${x} ${y} ${width} ${height} re f`);
  }

  strokeRect(x: number, y: number, width: number, height: number, color: PdfColor, lineWidth = 0.7): void {
    this.commands.push(`${colorStroke(color)} ${lineWidth} w ${x} ${y} ${width} ${height} re S`);
  }

  line(x1: number, y1: number, x2: number, y2: number, color: PdfColor, lineWidth = 0.7): void {
    this.commands.push(`${colorStroke(color)} ${lineWidth} w ${x1} ${y1} m ${x2} ${y2} l S`);
  }

  text(value: string, x: number, y: number, size = 9, color: PdfColor = COLORS.stone900, bold = false): void {
    const font = bold ? 'F2' : 'F1';
    this.commands.push(`BT /${font} ${size} Tf ${colorFill(color)} 1 0 0 1 ${x} ${y} Tm (${escapePdfLiteral(value)}) Tj ET`);
  }

  getStream(): string {
    return this.commands.join('\n');
  }
}

class PdfDocument {
  private pages: PdfPage[] = [];
  private currentPage: PdfPage;
  private cursorY = 0;

  constructor() {
    this.currentPage = this.createPage();
    this.currentPage.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, COLORS.background);
  }

  private createPage(): PdfPage {
    const page = new PdfPage();
    this.pages.push(page);
    return page;
  }

  private newPage(): void {
    this.currentPage = this.createPage();
    this.currentPage.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, COLORS.background);
    this.drawContinuationHeader();
  }

  private drawContinuationHeader(): void {
    this.currentPage.fillRect(0, PAGE_HEIGHT - 48, PAGE_WIDTH, 48, COLORS.stone900);
    this.currentPage.fillRect(0, PAGE_HEIGHT - 51, PAGE_WIDTH, 3, COLORS.rose700);
    this.currentPage.text('VOHUP  /  PERFORMANCE REPORT', MARGIN, PAGE_HEIGHT - 29, 10, COLORS.white, true);
    this.currentPage.text('CONTINUACAO DO RELATORIO', PAGE_WIDTH - 185, PAGE_HEIGHT - 29, 7, COLORS.stone300);
    this.cursorY = PAGE_HEIGHT - 76;
  }

  ensureSpace(height: number): void {
    if (this.cursorY - height < 55) this.newPage();
  }

  addHeader(modality: string, generatedAt: string): void {
    this.currentPage.fillRect(0, PAGE_HEIGHT - 155, PAGE_WIDTH, 155, COLORS.stone900);
    this.currentPage.fillRect(0, PAGE_HEIGHT - 159, PAGE_WIDTH, 4, COLORS.rose700);
    this.currentPage.text('VOHUP', MARGIN, PAGE_HEIGHT - 43, 26, COLORS.white, true);
    this.currentPage.text('RATIO  /  TRAINING INTELLIGENCE', MARGIN, PAGE_HEIGHT - 64, 8, COLORS.stone300);
    this.currentPage.text('RELATORIO DE', MARGIN, PAGE_HEIGHT - 101, 9, COLORS.stone300, true);
    this.currentPage.text('Desempenho esportivo', MARGIN, PAGE_HEIGHT - 125, 21, COLORS.white, true);
    this.currentPage.text(`MODALIDADE  ${modality}`, MARGIN, PAGE_HEIGHT - 145, 8, COLORS.stone300);
    this.currentPage.text(`GERADO EM  ${generatedAt}`, PAGE_WIDTH - 205, PAGE_HEIGHT - 145, 7, COLORS.stone300);
    this.cursorY = PAGE_HEIGHT - 187;
  }

  addSectionTitle(title: string, subtitle?: string): void {
    this.ensureSpace(40);
    this.currentPage.text(title.toUpperCase(), MARGIN, this.cursorY, 9, COLORS.stone900, true);
    if (subtitle) this.currentPage.text(subtitle, MARGIN, this.cursorY - 14, 7, COLORS.stone500);
    this.currentPage.line(MARGIN, this.cursorY - 22, PAGE_WIDTH - MARGIN, this.cursorY - 22, COLORS.stone200);
    this.cursorY -= 39;
  }

  addMetricCards(totals: PdfReportTotals, hasExecuted: boolean): void {
    const gap = 10;
    const cardWidth = (CONTENT_WIDTH - gap) / 2;
    const cardHeight = 68;
    const cards = [
      { label: 'DISTANCIA PLANEJADA', value: `${formatNumber(totals.plannedKm)} km`, secondary: `${formatNumber(totals.executedKm)} km executados`, accent: COLORS.stone900 },
      { label: 'DURACAO PLANEJADA', value: `${Math.round(totals.plannedMin)} min`, secondary: `${Math.round(totals.executedMin)} min executados`, accent: COLORS.stone900 },
      { label: 'TREINOS CONCLUIDOS', value: `${totals.completed} / ${totals.total}`, secondary: 'Treinos com execucao registrada', accent: COLORS.stone900 },
      { label: 'ADESAO AO PLANEJAMENTO', value: hasExecuted ? `${totals.adherence}%` : '--', secondary: hasExecuted ? 'Volume executado / planejado' : 'Sem execucoes registradas', accent: COLORS.rose700 },
    ];

    for (let index = 0; index < cards.length; index++) {
      const row = Math.floor(index / 2);
      const column = index % 2;
      const x = MARGIN + column * (cardWidth + gap);
      const y = this.cursorY - cardHeight - row * (cardHeight + gap);
      const card = cards[index];

      this.currentPage.fillRect(x, y, cardWidth, cardHeight, COLORS.white);
      this.currentPage.strokeRect(x, y, cardWidth, cardHeight, COLORS.stone200);
      this.currentPage.fillRect(x, y + cardHeight - 3, cardWidth, 3, card.accent);
      this.currentPage.text(card.label, x + 12, y + 48, 7, COLORS.stone500, true);
      this.currentPage.text(card.value, x + 12, y + 27, 15, card.accent, true);
      this.currentPage.text(card.secondary, x + 12, y + 11, 7, COLORS.stone500);
    }

    this.cursorY -= cardHeight * 2 + gap + 20;
  }

  private drawBar(label: string, planned: number, executed: number, maxValue: number, hasExecuted: boolean): void {
    const barWidth = CONTENT_WIDTH;
    const plannedWidth = Math.max(0, (planned / maxValue) * barWidth);
    const executedWidth = Math.max(0, (executed / maxValue) * barWidth);

    this.currentPage.text(label, MARGIN, this.cursorY, 8, COLORS.stone900, true);
    this.currentPage.text(`Planejado: ${formatNumber(planned)}  |  Executado: ${formatNumber(executed)}`, MARGIN, this.cursorY - 13, 7, COLORS.stone500);

    const barY = this.cursorY - 25;
    this.currentPage.fillRect(MARGIN, barY, barWidth, 5, COLORS.stone100);
    this.currentPage.fillRect(MARGIN, barY, plannedWidth, 5, COLORS.stone700);

    if (hasExecuted) {
      this.currentPage.fillRect(MARGIN, barY - 7, barWidth, 5, COLORS.stone100);
      this.currentPage.fillRect(MARGIN, barY - 7, executedWidth, 5, COLORS.rose700);
    }

    this.cursorY -= hasExecuted ? 48 : 40;
  }

  addComparison(rows: PdfReportDayRow[], hasExecuted: boolean): void {
    this.addSectionTitle('Comparativo de desempenho', 'Distancia e duracao planejadas versus executadas por data');

    if (rows.length === 0) {
      this.currentPage.text('Nenhum registro encontrado para o periodo selecionado.', MARGIN, this.cursorY, 8, COLORS.stone500);
      this.cursorY -= 25;
      return;
    }

    const maxKm = Math.max(1, ...rows.map(row => Math.max(row.plannedKm, row.executedKm)));
    const maxMinutes = Math.max(1, ...rows.map(row => Math.max(row.plannedMin, row.executedMin)));

    for (const row of rows) {
      this.ensureSpace(105);
      this.currentPage.text(row.label, MARGIN, this.cursorY, 9, COLORS.stone900, true);
      this.cursorY -= 17;
      this.drawBar('DISTANCIA (KM)', row.plannedKm, row.executedKm, maxKm, hasExecuted);
      this.drawBar('DURACAO (MIN)', row.plannedMin, row.executedMin, maxMinutes, hasExecuted);
      this.cursorY -= 5;
    }

    this.ensureSpace(20);
    this.currentPage.fillRect(MARGIN, this.cursorY, 7, 7, COLORS.stone700);
    this.currentPage.text('Planejado', MARGIN + 12, this.cursorY + 1, 7, COLORS.stone500);
    this.currentPage.fillRect(MARGIN + 83, this.cursorY, 7, 7, COLORS.rose700);
    this.currentPage.text('Executado', MARGIN + 95, this.cursorY + 1, 7, COLORS.stone500);
    this.cursorY -= 23;
  }

  addTrainingList(trainings: PdfReportTraining[]): void {
    this.addSectionTitle('Registros de treinamento', `${trainings.length} registros no filtro atual`);

    if (trainings.length === 0) {
      this.currentPage.text('Nenhum treino encontrado.', MARGIN, this.cursorY, 8, COLORS.stone500);
      this.cursorY -= 25;
      return;
    }

    for (const item of trainings) {
      this.ensureSpace(88);

      const name = String(item.name ?? item.type ?? 'Treino');
      const status = String(item.status ?? 'Planned');
      const plannedDistance = formatNumber(resolvePlannedKm(item));
      const executedDistance = formatNumber(resolveExecutedKm(item));
      const plannedDuration = resolvePlannedDuration(item);
      const executedDuration = resolveExecutedDuration(item);
      const sessions = item.sessions ?? [];
      const cardHeight = 76;

      this.currentPage.fillRect(MARGIN, this.cursorY - cardHeight + 9, CONTENT_WIDTH, cardHeight, COLORS.white);
      this.currentPage.strokeRect(MARGIN, this.cursorY - cardHeight + 9, CONTENT_WIDTH, cardHeight, COLORS.stone200);
      this.currentPage.fillRect(MARGIN, this.cursorY - cardHeight + 9, 3, cardHeight, COLORS.rose700);

      this.currentPage.text(`DATA PLANEJADA  ${formatDate(item.date)}`, MARGIN + 13, this.cursorY - 9, 7, COLORS.stone500);
      this.currentPage.text(name.slice(0, 65), MARGIN + 13, this.cursorY - 26, 10, COLORS.stone900, true);
      this.currentPage.text(`DISTANCIA  ${plannedDistance} / ${executedDistance} km`, MARGIN + 13, this.cursorY - 44, 7, COLORS.stone700);
      this.currentPage.text(`DURACAO  ${plannedDuration} / ${executedDuration}`, MARGIN + 13, this.cursorY - 59, 7, COLORS.stone700);
      this.currentPage.text(status.toUpperCase().slice(0, 20), PAGE_WIDTH - MARGIN - 90, this.cursorY - 9, 6.5, COLORS.stone500, true);

      this.cursorY -= cardHeight + 5;

      if (sessions.length > 0) {
        this.currentPage.text(`${sessions.length} SESSAO(ES) REGISTRADA(S)`, MARGIN + 3, this.cursorY, 7, COLORS.rose700, true);
        this.cursorY -= 15;

        for (let index = 0; index < sessions.length; index++) {
          const session = sessions[index];
          this.ensureSpace(43);

          this.currentPage.fillRect(MARGIN + 8, this.cursorY - 29, CONTENT_WIDTH - 8, 34, COLORS.stone100);
          this.currentPage.text(`SESSAO ${index + 1}  |  ${formatDate(session.finishedAt)}`, MARGIN + 17, this.cursorY - 8, 7, COLORS.stone700, true);
          this.currentPage.text(`${formatNumber(session.actualDistanceKm)} km  |  ${formatDuration(session.actualDuration)}  |  Ritmo ${formatPace(session.averagePaceMinKm)}`, MARGIN + 17, this.cursorY - 22, 7, COLORS.stone500);
          this.cursorY -= 40;
        }
      } else if (resolveExecutedKm(item) > 0 || item.actualDuration || item.executedDuration) {
        this.ensureSpace(25);
        this.currentPage.text('EXECUCAO REGISTRADA  |  Sem detalhamento de sessoes', MARGIN + 3, this.cursorY, 7, COLORS.stone500);
        this.cursorY -= 18;
      }

      this.cursorY -= 8;
    }
  }

  build(): Blob {
    this.pages.forEach((page, index) => {
      page.line(MARGIN, 34, PAGE_WIDTH - MARGIN, 34, COLORS.stone200, 0.6);
      page.text('VOHUP  /  TRAINING INTELLIGENCE', MARGIN, 21, 6.5, COLORS.stone500, true);
      page.text(`PAGINA ${index + 1} DE ${this.pages.length}`, PAGE_WIDTH - MARGIN - 75, 21, 6.5, COLORS.stone500);
    });

    const encoder = new TextEncoder();
    const objects: string[] = ['', ''];
    const pageReferences: number[] = [];

    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

    this.pages.forEach(page => {
      const contentId = objects.length + 1;
      const stream = page.getStream();
      const streamLength = encoder.encode(stream).length;
      objects.push(`<< /Length ${streamLength} >>\nstream\n${stream}\nendstream`);

      const pageId = objects.length + 1;
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
      pageReferences.push(pageId);
    });

    objects[0] = '<< /Type /Catalog /Pages 2 0 R >>';
    objects[1] = `<< /Type /Pages /Kids [${pageReferences.map(id => `${id} 0 R`).join(' ')}] /Count ${pageReferences.length} >>`;

    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];

    objects.forEach((object, index) => {
      offsets.push(encoder.encode(pdf).length);
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });

    const xrefPosition = encoder.encode(pdf).length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;

    for (let index = 1; index <= objects.length; index++) {
      pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
    }

    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPosition}\n%%EOF`;

    return new Blob([pdf], { type: 'application/pdf' });
  }
}

function formatPace(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '--:--';
  const totalSeconds = Math.round(value * 60);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} min/km`;
}

export function exportPerformancePdf(params: {
  modality: string;
  hasExecuted: boolean;
  totals: PdfReportTotals;
  seriesByDay: PdfReportDayRow[];
  trainings: PdfReportTraining[];
}): void {
  const { modality, hasExecuted, totals, seriesByDay, trainings } = params;
  const pdfDocument = new PdfDocument();

  pdfDocument.addHeader(
    modality === 'ALL' ? 'TODAS' : modality.toUpperCase(),
    new Date().toLocaleString('pt-BR'),
  );

  pdfDocument.addSectionTitle('Resumo de desempenho', 'Indicadores consolidados do periodo');
  pdfDocument.addMetricCards(totals, hasExecuted);
  pdfDocument.addComparison(seriesByDay, hasExecuted);
  pdfDocument.addTrainingList(trainings);

  const blob = pdfDocument.build();
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');

  link.href = url;
  link.download = 'VOHUP-desempenho-treino.pdf';
  window.document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}