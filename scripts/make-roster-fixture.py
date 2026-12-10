# Builds a synthetic roster .xlsx (fake data) for scripts/check-member-roster.mjs.
import sys, zipfile
headers = ["이름","학번","학과","학년","전화번호","재학여부","회비","OT참여여부","OT비","종총비","mt비","2학기봉사 참여여부"]
rows = [
  ["홍길동", 20241234, "소프트웨어학부", 2, "010-0000-0000", "재학", "O","O","O","O","O","O"],
  ["김&amp;테스트", "2023 5678", "경영학부", 3, "010-1111-1111", "휴학", "","","","","",""],
  ["", 20220001, "디자인학과", 4, "", "", "","","","","",""],
  ["이상한", 1234, "법학부", 1, "", "", "","","","","",""],
]
shared = []
def s(v):
    if v not in shared: shared.append(v)
    return shared.index(v)
def col(i): return chr(65+i)
xml_rows = ['<row r="1"><c r="A1" t="inlineStr"><is><t>2026 회원 명단</t></is></c></row>', '<row r="2"/>']
for r, row in enumerate([headers]+rows, start=3):
    cells = []
    for i, v in enumerate(row):
        if v == "": continue
        if isinstance(v, int): cells.append(f'<c r="{col(i)}{r}"><v>{v}</v></c>')
        else: cells.append(f'<c r="{col(i)}{r}" t="s"><v>{s(v)}</v></c>')
    xml_rows.append(f'<row r="{r}">{"".join(cells)}</row>')
sheet = '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + "".join(xml_rows) + '</sheetData></worksheet>'
sst = '<?xml version="1.0"?><sst>' + "".join(f'<si><t>{v}</t><rPh><t>x</t></rPh></si>' for v in shared) + '</sst>'
# Tab 1 is a non-roster sheet written with prefixed tags (<x:row>), tab 2 is the roster.
memo = '<?xml version="1.0"?><x:worksheet xmlns:x="m"><x:sheetData><x:row r="1"><x:c r="A1" t="inlineStr"><x:is><x:t>회비 메모</x:t></x:is></x:c></x:row></x:sheetData></x:worksheet>'
wb = '<?xml version="1.0"?><x:workbook xmlns:x="m" xmlns:r="r"><x:sheets><x:sheet name="메모" sheetId="2" r:id="rId1"/><x:sheet name="2026-2 명단" sheetId="1" r:id="rId7"/></x:sheets></x:workbook>'
rels = '<?xml version="1.0"?><Relationships><Relationship Id="rId1" Type="ws" Target="/xl/worksheets/memo.xml"/><Relationship Id="rId7" Type="ws" Target="worksheets/sheet3.xml"/></Relationships>'
with zipfile.ZipFile(sys.argv[1], "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("xl/workbook.xml", wb); z.writestr("xl/_rels/workbook.xml.rels", rels)
    z.writestr("xl/worksheets/memo.xml", memo); z.writestr("xl/worksheets/sheet3.xml", sheet); z.writestr("xl/sharedStrings.xml", sst)
