export const downloadSalePdf = async (req, res, next) => {
  console.log(">>> RUTA PDF ALCANZADA. ID recibido:", req.params.id)
  try {
    const rawId = req.params.id
    const saleId = isNaN(rawId) ? rawId : Number(rawId)
    console.log(">>> ID convertido para búsqueda:", saleId)

    const sale = await prisma.sale.findUnique({
      where: { id: saleId },
      include: {
        customer: true,
        user: true,
        items: { include: { product: true } },
        company: true,
        branch: true
      }
    })

    console.log(">>> Resultado de búsqueda en Prisma:", sale ? `Encontrado ID ${sale.id}` : "NO ENCONTRADO (null)")

    if (!sale) {
      return res.status(404).json({ error: `Venta no encontrada para ID: ${saleId}` })
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Ticket #${sale.saleNumber}</title>
        <style>
          body { font-family: 'Courier New', Courier, monospace; font-size: 12px; width: 300px; margin: 0 auto; padding: 10px; color: #000; }
          .center { text-align: center; }
          .bold { font-weight: bold; }
          .line { border-bottom: 1px dashed #000; margin: 8px 0; }
          table { width: 100%; border-collapse: collapse; }
          th, td { text-align: left; padding: 3px 0; font-size: 11px; }
          .right { text-align: right; }
        </style>
      </head>
      <body onload="window.print();">
        <div class="center">
          <div class="bold" style="font-size: 14px;">${sale.company?.name || 'GLOBAL POS'}</div>
          <div>${sale.branch?.name || 'Sucursal Central'}</div>
          <div>NIT/NRC: ${sale.company?.nrc || 'N/D'}</div>
        </div>
        <div class="line"></div>
        <div><strong>Factura:</strong> ${sale.saleNumber}</div>
        <div><strong>Fecha:</strong> ${new Date(sale.createdAt).toLocaleString('es-SV')}</div>
        <div><strong>Cliente:</strong> ${sale.customer?.name || 'Consumidor Final'}</div>
        <div><strong>Cajero:</strong> ${sale.user?.name || 'Sistema'}</div>
        <div class="line"></div>
        <table>
          <thead>
            <tr>
              <th>Cant Descripción</th>
              <th class="right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            ${sale.items.map(item => `
              <tr>
                <td colspan="2">${item.quantity}x ${item.product?.name || 'Articulo'}</td>
              </tr>
              <tr>
                <td>&nbsp;&nbsp;@$${Number(item.unitPrice).toFixed(2)}</td>
                <td class="right">$${Number(item.subtotal).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <div class="line"></div>
        <table>
          <tr><td>SUBTOTAL:</td><td class="right">$${Number(sale.subtotal).toFixed(2)}</td></tr>
          ${Number(sale.discount) > 0 ? `<tr><td>DESCUENTO:</td><td class="right">-$${Number(sale.discount).toFixed(2)}</td></tr>` : ''}
          <tr class="bold" style="font-size: 13px;"><td>TOTAL A PAGAR:</td><td class="right">$${Number(sale.total).toFixed(2)}</td></tr>
          <tr><td>FORMA PAGO:</td><td class="right">${sale.paymentMethod}</td></tr>
          ${sale.paymentMethod === 'CASH' ? `
            <tr><td>EFECTIVO:</td><td class="right">$${Number(sale.amountPaid).toFixed(2)}</td></tr>
            <tr><td>CAMBIO:</td><td class="right">$${Number(sale.changeAmount).toFixed(2)}</td></tr>
          ` : ''}
        </table>
        <div class="line"></div>
        <div class="center">
          ¡Gracias por su compra!<br>
          Comprobante electrónico
        </div>
      </body>
      </html>
    `

    res.setHeader('Content-Type', 'text/html')
    res.send(htmlContent)
  } catch (error) {
    console.error(">>> ERROR EN CONTROLADOR PDF:", error)
    next(error)
  }
}