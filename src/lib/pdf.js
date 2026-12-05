import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { money, dateLabel } from './format';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Hoja de deudas con diseño de tabla tipo Excel:
 *  - cabecera con el color de la tienda
 *  - filas alternadas blanco / color suave de la tienda
 *  - logo de la tienda si existe
 */
export function buildDebtsHTML({ debts, store, title = 'LISTA DE DEUDAS' }) {
  const accent = store?.accentColor || '#4F46E5';
  const stripe = store?.stripeColor || '#EEF0FF';
  const logo = store?.logo || null;
  const currency = store?.currency || 'Bs';

  const total = debts.reduce((a, d) => a + (Number(d.total) || 0), 0);
  const totalQty = debts.reduce((a, d) => a + (Number(d.qty) || 0), 0);

  const rows = debts
    .map(
      (d, i) => `
      <tr class="${i % 2 === 1 ? 'alt' : ''}">
        <td class="c idx">${i + 1}</td>
        <td>${esc(d.product)}${d.person ? `<div class="person">Deudor: ${esc(d.person)}</div>` : ''}</td>
        <td class="c">${esc(d.qty)}</td>
        <td class="r">${esc(money(d.unitPrice ?? d.price ?? (Number(d.qty) ? Number(d.total) / Number(d.qty) : d.total), currency))}</td>
        <td class="r b">${esc(money(d.total, currency))}</td>
        <td class="c time">${esc(dateLabel(d.recordedAt || d.createdAt) || 'Sin fecha registrada')}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
         color: #111827; margin: 0; font-size: 13px; }
  .head { display: flex; align-items: center; gap: 14px;
          border-bottom: 3px solid ${accent}; padding-bottom: 14px; margin-bottom: 18px; }
  .logo { width: 58px; height: 58px; border-radius: 12px; object-fit: cover;
          border: 1px solid #E4E7F0; background: #fff; }
  .logo-ph { width: 58px; height: 58px; border-radius: 12px; background: ${accent};
              color: #fff; font-size: 26px; font-weight: 800; display: flex;
              align-items: center; justify-content: center; }
  .brand { font-size: 21px; font-weight: 800; color: ${accent}; letter-spacing: -0.3px; }
  .brand small { display: block; font-size: 10px; font-weight: 700; color: #6B7280;
                 letter-spacing: 1.6px; margin-top: 3px; }
  .meta { margin-left: auto; text-align: right; font-size: 11px; color: #6B7280; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; border: 1px solid #D7DBE5; }
  thead th { background: ${accent}; color: #fff; font-size: 10px; letter-spacing: 0.9px;
             text-transform: uppercase; padding: 10px 9px; text-align: left;
             border-right: 1px solid rgba(255,255,255,0.25); }
  thead th:last-child { border-right: 0; }
  tbody td { padding: 8px 7px; border-bottom: 1px solid #E4E7F0; border-right: 1px solid #E4E7F0;
             font-size: 11.5px; vertical-align: top; }
  .person { color: #596579; font-size: 10px; margin-top: 3px; }
  td.time { font-size: 10px; white-space: nowrap; }
  tbody td:last-child { border-right: 0; }
  tbody tr.alt { background: ${stripe}; }
  tbody tr:last-child td { border-bottom: 0; }
  td.c { text-align: center; } td.r { text-align: right; } td.b { font-weight: 700; }
  td.idx { color: #6B7280; width: 34px; }
  tfoot td { background: ${accent}; color: #fff; font-weight: 800; font-size: 13px;
             padding: 11px 9px; border: 0; }
  tfoot td.r { text-align: right; }
  .foot { margin-top: 22px; padding-top: 10px; border-top: 1px dashed #D1D5DB;
          font-size: 10px; color: #6B7280; text-align: center; line-height: 1.7; }
</style></head>
<body>
  <div class="head">
    ${logo ? `<img class="logo" src="${esc(logo)}" alt="logo" />` : `<div class="logo-ph">${esc((store?.name || 'T').charAt(0).toUpperCase())}</div>`}
    <div>
      <div class="brand">${esc(store?.name || 'Mi Tienda')}<small>${esc(title)}</small></div>
    </div>
    <div class="meta">
      <div>Impreso: ${esc(dateLabel(new Date().toISOString()))}</div>
      <div>${debts.length} deuda(s)</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="c" style="width:34px">#</th>
        <th>Producto / persona</th>
        <th class="c" style="width:52px">Cant.</th>
        <th class="r" style="width:90px">Precio unit.</th>
        <th class="r" style="width:95px">Total</th>
        <th class="c" style="width:118px">Anotada</th>
      </tr>
    </thead>
    <tbody>${rows || '<tr><td colspan="6" class="c" style="padding:22px;color:#6B7280">Sin deudas anotadas</td></tr>'}</tbody>
    <tfoot>
      <tr>
        <td colspan="2">TOTAL GENERAL</td>
        <td class="c">${totalQty}</td>
        <td></td>
        <td class="r">${esc(money(total, currency))}</td>
        <td></td>
      </tr>
    </tfoot>
  </table>

  <div class="foot">Documento generado con Tienda Pro · ${esc(store?.name || '')}</div>
</body></html>`;
}

/** Abre el diálogo de impresión (o el del navegador en web). */
export async function printHTML(html) {
  if (Platform.OS === 'web') {
    const w = window.open('', '_blank');
    if (!w) throw new Error('El navegador bloqueó la ventana. Permite las ventanas emergentes.');
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 500);
    return;
  }
  await Print.printAsync({ html });
}

/** Genera un PDF y abre el menú de compartir/guardar. */
export async function sharePDF(html, filename = 'deudas') {
  if (Platform.OS === 'web') {
    // En web no hay PDF nativo: se imprime (Guardar como PDF en el diálogo).
    await printHTML(html);
    return { printed: true };
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Compartir PDF',
      UTI: 'com.adobe.pdf',
    });
    return { uri };
  }
  return { uri };
}
