import { money, dateLabel } from './format.js';

// Genera el HTML de la factura. Se usa tanto para imprimir como para
// compartir como PDF desde el movil.
export function buildInvoiceHTML({ sale, storeName, currency, invoiceNumber }) {
  const rows = (sale.items || [])
    .map(
      (it, i) => `
      <tr>
        <td class="c">${i + 1}</td>
        <td>${escapeHtml(it.name)}</td>
        <td class="c">${it.qty}</td>
        <td class="r">${money(it.price, currency)}</td>
        <td class="r b">${money(it.qty * it.price, currency)}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Factura ${invoiceNumber}</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #111827; margin: 0; padding: 0; font-size: 13px;
  }
  .head { display: flex; justify-content: space-between; align-items: flex-start;
          border-bottom: 3px solid #4F46E5; padding-bottom: 14px; margin-bottom: 20px; }
  .brand { font-size: 22px; font-weight: 800; color: #4F46E5; letter-spacing: -0.4px; }
  .brand small { display: block; font-size: 11px; font-weight: 600; color: #6B7280;
                 letter-spacing: 1.4px; margin-top: 3px; }
  .meta { text-align: right; font-size: 12px; color: #374151; line-height: 1.7; }
  .meta .num { font-size: 15px; font-weight: 800; color: #111827; }
  .box { background: #F6F7FB; border: 1px solid #E4E7F0; border-radius: 10px;
         padding: 12px 14px; margin-bottom: 18px; }
  .box .lbl { font-size: 9px; font-weight: 800; color: #6B7280; letter-spacing: 1px; }
  .box .val { font-size: 14px; font-weight: 700; margin-top: 3px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  thead th { background: #4F46E5; color: #fff; font-size: 10px; letter-spacing: 0.8px;
             text-transform: uppercase; padding: 9px 8px; text-align: left; }
  thead th.c { text-align: center; } thead th.r { text-align: right; }
  tbody td { padding: 9px 8px; border-bottom: 1px solid #E4E7F0; font-size: 12.5px; }
  tbody tr:nth-child(even) { background: #FAFBFE; }
  td.c { text-align: center; } td.r { text-align: right; } td.b { font-weight: 700; }
  .totals { margin-left: auto; width: 260px; }
  .totals .line { display: flex; justify-content: space-between; padding: 6px 0;
                  font-size: 12.5px; color: #374151; }
  .totals .grand { border-top: 2px solid #111827; margin-top: 6px; padding-top: 10px;
                   font-size: 17px; font-weight: 800; color: #111827; }
  .foot { margin-top: 26px; padding-top: 12px; border-top: 1px dashed #D1D5DB;
          font-size: 10.5px; color: #6B7280; text-align: center; line-height: 1.7; }
  .thanks { text-align: center; font-size: 13px; font-weight: 700; color: #4F46E5;
            margin-top: 18px; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <div class="brand">${escapeHtml(storeName || 'Mi Tienda')}<small>FACTURA DE VENTA</small></div>
    </div>
    <div class="meta">
      <div class="num">N&deg; ${escapeHtml(invoiceNumber)}</div>
      <div>${escapeHtml(dateLabel(sale.createdAt) || '')}</div>
    </div>
  </div>

  <div class="box">
    <div class="lbl">CLIENTE</div>
    <div class="val">${escapeHtml(sale.customer || 'Consumidor final')}</div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="c" style="width:34px">#</th>
        <th>Producto</th>
        <th class="c" style="width:56px">Cant.</th>
        <th class="r" style="width:96px">Precio</th>
        <th class="r" style="width:104px">Subtotal</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>

  <div class="totals">
    <div class="line"><span>Articulos</span><span>${(sale.items || []).reduce((a, i) => a + i.qty, 0)}</span></div>
    <div class="line grand"><span>TOTAL</span><span>${money(sale.total, currency)}</span></div>
  </div>

  <div class="thanks">&iexcl;Gracias por su compra!</div>
  <div class="foot">
    Documento generado con Tienda Pro &middot; ${escapeHtml(dateLabel(new Date().toISOString()))}
  </div>
</body>
</html>`;
}

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
