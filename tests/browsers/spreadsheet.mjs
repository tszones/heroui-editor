const cell = (row, column) =>
  column % 3 === 2
    ? String((row * 37 + column * 11) % 9000)
    : `Item ${row + 1}-${column + 1}`;

const list = (length, make) =>
  Array.from({ length }, (_, index) => make(index));

/** What every cell of the copied range says, row by row. */
export const sheetCells = (rows, columns) =>
  list(rows, (row) => list(columns, (column) => cell(row, column)));

/** A range the way Excel puts it on the clipboard. WPS writes the same. */
export function copiedSheet(rows, columns) {
  const cells = sheetCells(rows, columns);
  const lines = cells.map(
    (row, y) =>
      ` <tr height=20 style='height:15.0pt'>\r\n${row
        .map((text, x) => {
          const number = x % 3 === 2;
          const size =
            y === 0 ? ` width=87 style='height:15.0pt;width:65pt'` : '';
          return `  <td ${x === 0 ? 'height=20 ' : ''}class=${number ? 'xl66 align=right' : 'xl65'}${size}>${text}</td>\r\n`;
        })
        .join('')} </tr>\r\n`
  );
  return {
    'text/plain': cells.map((row) => `${row.join('\t')}\r\n`).join(''),
    'text/html': `<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta http-equiv=Content-Type content="text/html; charset=utf-8">
<meta name=ProgId content=Excel.Sheet>
<meta name=Generator content="Microsoft Excel 15">
<style>
<!--table
	{mso-displayed-decimal-separator:"\\.";
	mso-displayed-thousand-separator:"\\,";}
tr
	{mso-height-source:auto;}
td
	{padding-top:1px;
	padding-right:1px;
	padding-left:1px;
	mso-ignore:padding;
	color:black;
	font-size:11.0pt;
	font-weight:400;
	font-family:Calibri, sans-serif;
	mso-number-format:General;
	text-align:general;
	vertical-align:bottom;
	white-space:nowrap;}
.xl65
	{border:.5pt solid windowtext;}
.xl66
	{mso-number-format:"\\#\\,\\#\\#0";
	border:.5pt solid windowtext;}
-->
</style>
</head>
<body link="#0563C1" vlink="#954F72">
<table border=0 cellpadding=0 cellspacing=0 width=870 style='border-collapse:collapse;width:650pt'>
<!--StartFragment-->
 <col width=87 span=${columns} style='width:65pt'>
${lines.join('')}<!--EndFragment-->
</table>
</body>
</html>
`,
  };
}
