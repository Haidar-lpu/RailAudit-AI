import subprocess
import os
import re

html_content = '''<!DOCTYPE html>
<html>
<head>
<style>
@page {
    size: A4 portrait;
    margin: 12mm 15mm 15mm 15mm;
}
* {
    box-sizing: border-box;
}
body {
    font-family: 'Segoe UI', Arial, sans-serif;
    margin: 0;
    padding: 0;
    color: #1e293b;
}
.page {
    page-break-after: always;
    height: 265mm;
    max-height: 265mm;
    overflow: hidden;
    padding: 5mm;
    position: relative;
}
.page:last-child {
    page-break-after: avoid;
}
</style>
</head>
<body>
'''

for i in range(1, 26):
    html_content += f'<div class="page"><h2>Page {i} of 25</h2><p>Testing page {i}</p></div>\n'

html_content += '</body></html>'

os.makedirs('scratch', exist_ok=True)
with open('scratch/test_25pages.html', 'w', encoding='utf-8') as f:
    f.write(html_content)

html_path = os.path.abspath('scratch/test_25pages.html')
pdf_path = os.path.abspath('scratch/test_25pages.pdf')

cmd = [
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    f'--print-to-pdf={pdf_path}',
    html_path
]
subprocess.run(cmd, check=True)

with open(pdf_path, 'rb') as f:
    pdf_data = f.read()

pages = re.findall(rb'/Type\s*/Page[^s]', pdf_data)
print('Generated PDF Page Count:', len(pages))
