from pathlib import Path
import openpyxl,fitz
for lang in ['ar','en']:
 for scenario,expected in [('annual',20),('cross',3),('empty',0)]:
  name=Path('evidence/final-'+lang+'-'+scenario)
  book=openpyxl.load_workbook(name.with_suffix('.xlsx'))
  rows=list(book.active.values)
  assert rows[-1][3:5]==(expected,expected)
  if scenario=='annual':assert rows[-4]==(2026,21,1,22,52,74,20,54)
  pdf=fitz.open(name.with_suffix('.pdf'))
  assert len(pdf)==1
  pix=pdf[0].get_pixmap()
  assert not pix.is_unicolor
  print('PASS',lang,scenario,'XLSX totals',expected,'PDF rendered',pix.width,pix.height)
