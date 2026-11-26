import os
import subprocess
import re

def create_report_html():
    css = """
    @page {
        size: A4 portrait;
        margin: 10mm 12mm 12mm 12mm;
    }
    * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    body {
        font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
        color: #1e293b;
        background: #ffffff;
        margin: 0;
        padding: 0;
        font-size: 8.5pt;
        line-height: 1.35;
    }
    .page {
        page-break-after: always;
        height: 272mm;
        max-height: 272mm;
        overflow: hidden;
        position: relative;
        padding: 4mm 2mm 6mm 2mm;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
    }
    .page:last-child {
        page-break-after: avoid;
    }
    .page-header {
        border-bottom: 1.5px solid #0f294a;
        padding-bottom: 2mm;
        margin-bottom: 3mm;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 7.5pt;
        color: #475569;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
    }
    .page-header .brand {
        color: #0f294a;
        font-weight: bold;
    }
    .page-footer {
        border-top: 1px solid #cbd5e1;
        padding-top: 2mm;
        margin-top: 2mm;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 7.5pt;
        color: #64748b;
    }
    .page-footer .page-number {
        font-weight: bold;
        color: #0f294a;
    }
    .content-body {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
    }
    h1, h2, h3, h4 {
        color: #0f294a;
        margin-top: 0;
        margin-bottom: 1.5mm;
        font-weight: 700;
    }
    h1 { font-size: 15pt; line-height: 1.2; }
    h2 { font-size: 11.5pt; border-left: 3.5px solid #0284c7; padding-left: 2mm; margin-bottom: 2mm; }
    h3 { font-size: 9.5pt; color: #1e3a8a; margin-top: 1.5mm; margin-bottom: 1mm; }
    h4 { font-size: 8.5pt; color: #334155; margin-bottom: 1mm; }
    p { margin: 0 0 1.5mm 0; text-align: justify; }
    ul, ol { margin: 0 0 1.5mm 0; padding-left: 4.5mm; }
    li { margin-bottom: 0.8mm; }
    
    /* Tables */
    table {
        width: 100%;
        border-collapse: collapse;
        margin-bottom: 2mm;
        font-size: 7.8pt;
    }
    th, td {
        border: 1px solid #cbd5e1;
        padding: 1.2mm 2mm;
        text-align: left;
        vertical-align: top;
    }
    th {
        background-color: #f1f5f9;
        color: #0f294a;
        font-weight: 600;
    }
    tr:nth-child(even) td {
        background-color: #f8fafc;
    }

    /* Cards & Boxes */
    .card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 4px;
        padding: 2.5mm;
        margin-bottom: 2mm;
    }
    .callout {
        background: #f0fdf4;
        border-left: 3.5px solid #16a34a;
        padding: 2mm 2.5mm;
        margin-bottom: 2mm;
        font-size: 8pt;
    }
    .callout-info {
        background: #f0f9ff;
        border-left: 3.5px solid #0284c7;
        padding: 2mm 2.5mm;
        margin-bottom: 2mm;
        font-size: 8pt;
    }
    .callout-warning {
        background: #fffbeb;
        border-left: 3.5px solid #f59e0b;
        padding: 2mm 2.5mm;
        margin-bottom: 2mm;
        font-size: 8pt;
    }
    .badge {
        display: inline-block;
        padding: 0.5mm 1.8mm;
        font-size: 7pt;
        font-weight: 600;
        border-radius: 3px;
        text-transform: uppercase;
        margin-right: 1mm;
    }
    .badge-primary { background: #e0f2fe; color: #0369a1; }
    .badge-success { background: #dcfce7; color: #15803d; }
    .badge-danger { background: #fee2e2; color: #b91c1c; }
    .badge-warning { background: #fef3c7; color: #b45309; }
    .badge-neutral { background: #f1f5f9; color: #475569; }

    /* Code blocks */
    pre, code {
        font-family: 'Consolas', 'Courier New', monospace;
    }
    pre {
        background: #0f172a;
        color: #f8fafc;
        padding: 2mm 2.5mm;
        border-radius: 4px;
        font-size: 7.2pt;
        line-height: 1.3;
        margin: 0 0 2mm 0;
        overflow: hidden;
    }
    code {
        background: #f1f5f9;
        color: #0f294a;
        padding: 0.2mm 1mm;
        border-radius: 2px;
        font-size: 7.8pt;
    }
    pre code {
        background: transparent;
        color: inherit;
        padding: 0;
    }

    /* Grid layouts */
    .grid-2 {
        display: flex;
        gap: 3mm;
        margin-bottom: 2mm;
    }
    .grid-2 > div {
        flex: 1;
    }
    .grid-3 {
        display: flex;
        gap: 2.5mm;
        margin-bottom: 2mm;
    }
    .grid-3 > div {
        flex: 1;
    }
    .grid-4 {
        display: flex;
        gap: 2mm;
        margin-bottom: 2mm;
    }
    .grid-4 > div {
        flex: 1;
    }

    /* UI Mockup representations */
    .ui-mockup {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 5px;
        overflow: hidden;
        margin-bottom: 2mm;
        box-shadow: 0 1px 3px rgba(0,0,0,0.05);
    }
    .ui-mockup-header {
        background: #0f294a;
        color: #ffffff;
        padding: 1.5mm 3mm;
        font-size: 7.5pt;
        font-weight: 600;
        display: flex;
        justify-content: space-between;
    }
    .ui-mockup-body {
        padding: 2.5mm;
        font-size: 7.8pt;
        background: #f8fafc;
    }

    /* Cover Page specific */
    .cover-page {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        height: 100%;
        text-align: center;
        padding: 12mm 5mm;
    }
    .cover-univ {
        font-size: 13pt;
        font-weight: 700;
        color: #0f294a;
        text-transform: uppercase;
        letter-spacing: 1px;
    }
    .cover-dept {
        font-size: 10pt;
        color: #475569;
        font-weight: 600;
        margin-top: 1mm;
    }
    .cover-title-box {
        background: linear-gradient(135deg, #0f294a 0%, #1e3a8a 100%);
        color: #ffffff;
        padding: 8mm 6mm;
        border-radius: 8px;
        margin: 6mm 0;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
    }
    .cover-title {
        font-size: 20pt;
        font-weight: 800;
        color: #ffffff;
        margin-bottom: 2mm;
        letter-spacing: -0.5px;
    }
    .cover-subtitle {
        font-size: 10.5pt;
        font-weight: 400;
        color: #93c5fd;
        line-height: 1.4;
    }
    .cover-meta {
        font-size: 9pt;
        margin-top: 3mm;
        color: #cbd5e1;
    }
    .cover-details-table {
        margin: 0 auto 5mm auto;
        width: 85%;
        text-align: left;
        font-size: 8.5pt;
    }
    .cover-details-table td {
        padding: 2mm 3mm;
        border: none;
    }
    .cover-details-table tr:nth-child(even) td {
        background: transparent;
    }
    """

    pages_html = []

    # ---------------- PAGE 1: COVER PAGE ----------------
    pages_html.append(f"""
    <div class="page" id="page-1">
        <div class="cover-page">
            <div>
                <div class="cover-univ">School of Computer Science & Engineering</div>
                <div class="cover-dept">Lovely Professional University, Punjab</div>
                <div style="width: 60px; height: 3px; background: #0284c7; margin: 3mm auto;"></div>
                <div style="font-size: 9.5pt; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">
                    Department of Web Development & Information Technology
                </div>
            </div>

            <div class="cover-title-box">
                <div style="font-size: 10pt; text-transform: uppercase; letter-spacing: 1.5px; color: #fbbf24; font-weight: 700; margin-bottom: 2mm;">
                    Academic Task 1: Comprehensive Capstone Project Report
                </div>
                <div class="cover-title">RAILAUDIT AI</div>
                <div class="cover-subtitle">
                    AI-Powered Railway Food Quality Audit & Passenger Grievance Redressal Platform
                </div>
                <div class="cover-meta">
                    Course Code: <strong>INT252</strong> | Course Title: <strong>Web App Development with ReactJS</strong>
                </div>
            </div>

            <div>
                <table class="cover-details-table">
                    <tr>
                        <td style="width: 40%; font-weight: bold; color: #0f294a;">Student Name:</td>
                        <td style="color: #1e293b; font-weight: 600;">Haidar</td>
                    </tr>
                    <tr>
                        <td style="font-weight: bold; color: #0f294a;">Registration / Roll No:</td>
                        <td style="color: #1e293b;">122XXXXX (B.Tech Computer Science & Engineering)</td>
                    </tr>
                    <tr>
                        <td style="font-weight: bold; color: #0f294a;">Course Code & Title:</td>
                        <td style="color: #1e293b;">INT252: Web App Development with ReactJS</td>
                    </tr>
                    <tr>
                        <td style="font-weight: bold; color: #0f294a;">Academic Task Type:</td>
                        <td style="color: #1e293b;">Academic Task 1 (Project) — Max Marks: 30</td>
                    </tr>
                    <tr>
                        <td style="font-weight: bold; color: #0f294a;">Bloom's Learning Level:</td>
                        <td style="color: #1e293b;">Level 6: Create (CO1, CO2, CO3, CO4, CO5, CO6)</td>
                    </tr>
                    <tr>
                        <td style="font-weight: bold; color: #0f294a;">Date of Allotment:</td>
                        <td style="color: #1e293b;">26-08-2026</td>
                    </tr>
                    <tr>
                        <td style="font-weight: bold; color: #0f294a;">Date of Final Submission:</td>
                        <td style="color: #1e293b;">November 2026</td>
                    </tr>
                    <tr>
                        <td style="font-weight: bold; color: #0f294a;">Technology Stack:</td>
                        <td style="color: #1e293b;">React 18.3+, Next.js 14 App Router, JavaScript ES6+, Tailwind CSS</td>
                    </tr>
                </table>

                <div style="display: flex; justify-content: center; gap: 2mm; margin-top: 3mm;">
                    <span class="badge badge-primary">React 18.3.1</span>
                    <span class="badge badge-success">Tailwind CSS 3.4</span>
                    <span class="badge badge-warning">Next.js 14.2</span>
                    <span class="badge badge-danger">Pure JavaScript ES6+</span>
                    <span class="badge badge-neutral">In-Memory State</span>
                </div>
            </div>

            <div style="font-size: 7.5pt; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 3mm;">
                Submitted in partial fulfillment of the requirements for the degree of Bachelor of Technology in Computer Science & Engineering
            </div>
        </div>
    </div>
    """)

    # We will build pages 2 to 25 programmatically with high technical density
    return css, pages_html

print("Generator script template ready.")
