import {digits} from '../i18n/format.js'
import { strToU8, zipSync } from 'fflate'

const escapeXML = value => String(value).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
  .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

function spreadsheet(rows, rtl) {
  // Inline strings keep even user-supplied values beginning with "=" literal.
  const cells = rows.map(row => '<row>' + row.map(value => typeof value === 'number'
    ? '<c><v>' + value + '</v></c>'
    : '<c t="inlineStr"><is><t>' + escapeXML(value) + '</t></is></c>').join('') + '</row>').join('')
  const schema = 'http://schemas.openxmlformats.org/'
  const ns = schema + 'spreadsheetml/2006/main'
  const rel = schema + 'officeDocument/2006/relationships'
  const link = (type, target) => `<Relationships xmlns="${schema}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`
  const files = {
    '[Content_Types].xml': `<Types xmlns="${schema}package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels': link('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml': `<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="RETAC" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': link('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0" rightToLeft="${Number(rtl)}"/></sheetViews>
      <cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="8" width="22" customWidth="1"/></cols>
      <sheetData>${cells}</sheetData></worksheet>`,
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(xml)])))
}

// Use the browser's native Arabic shaping, without sending names to a font service.
async function printable(rows, rtl) {
  const { PDFDocument } = await import('pdf-lib')
  const pdf = await PDFDocument.create()
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1684
  canvas.height = 1190
  const ctx = canvas.getContext('2d')
  const [name, period, annualHeader, ...body] = rows
  const records = body.findIndex(row => row.length === 5)
  const perPage = 21
  for (let i = 0; i < body.length; i += perPage) {
    ctx.fillStyle = 'white'
    ctx.fillRect(0,0,1684,1190)
    ctx.textAlign = 'center'
    ctx.direction = rtl ? 'rtl' : 'ltr'
    ctx.font = 'bold 32px sans-serif'
    ctx.fillStyle = '#352e80'
    ctx.fillText('RETAC HR   ·   ' + name.join('   ·   '),842,72,1550)
    ctx.font = '24px sans-serif'
    ctx.fillText(period.join('   —   '),842,118)
    const slice = body.slice(i,i + perPage)
    const header = i > records ? body[records] : annualHeader
    ;[header, ...slice].forEach((row, n) => {
      const y = 150 + n * 44
      const highlight = !n || row === body[records] || row === body.at(-1)
      ctx.fillStyle = highlight ? '#423c8a' : n % 2 ? '#f0effa' : '#fff'
      ctx.fillRect(42,y,1600,44)
      ctx.fillStyle = highlight ? '#fff' : '#141629'
      const w = 1600 / row.length
      row.forEach((value, j) => ctx.fillText(digits(value,rtl?'ar':'en'),42 + (rtl ? row.length-j-.5 : j+.5)*w,y+30,w-8))
    })
    ctx.fillStyle = '#423c8a'
    ctx.fillText((i/perPage+1) + ' / ' + Math.ceil(body.length/perPage),842,1160)
    const page = pdf.addPage([842,595])
    page.drawImage(await pdf.embedPng(canvas.toDataURL()), { x:0, y:0, width:842, height:595 })
  }
  return pdf.save()
}

export async function downloadReport(rows, rtl, format) {
  const pdf = format === 'pdf'
  const bytes = pdf ? await printable(rows, rtl) : spreadsheet(rows, rtl)
  const type = pdf ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([bytes], { type }))
  link.download = 'RETAC-' + rows[1].join('_').replaceAll('/','-') + '.' + format
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
