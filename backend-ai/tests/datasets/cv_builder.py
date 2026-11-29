"""Utility untuk merender sampel CV anonim dari dataset JSON menjadi file .pdf / .docx nyata."""
from __future__ import annotations

from pathlib import Path
from typing import Any

from docx import Document
from reportlab.pdfgen import canvas


def _build_lines(cv: dict[str, Any]) -> list[str]:
    lines: list[str] = [cv["candidate_code"], cv["contact"], ""]
    if cv.get("summary"):
        lines.extend([cv.get("summary_heading", "Ringkasan"), cv["summary"], ""])
    if cv.get("experiences"):
        lines.append(cv.get("experience_heading", "Pengalaman Kerja"))
        for bullet in cv["experiences"]:
            lines.append(f"• {bullet}")
        lines.append("")
    if cv.get("education"):
        lines.extend([cv.get("education_heading", "Pendidikan"), cv["education"], ""])
    if cv.get("skills_text"):
        lines.extend([cv.get("skills_heading", "Keterampilan"), cv["skills_text"]])
    return lines


def render_cv_file(cv: dict[str, Any], out_dir: Path) -> Path:
    """Render satu CV sintetis sesuai `layout` ke .pdf atau .docx pada `out_dir`."""
    out_dir.mkdir(parents=True, exist_ok=True)
    layout = cv.get("layout", "docx_ats")
    cv_id = cv["id"]

    if layout in {"pdf_1col", "pdf_2col"}:
        import textwrap

        path = out_dir / f"{cv_id}.pdf"
        c = canvas.Canvas(str(path))
        if layout == "pdf_2col":
            c.drawString(54, 780, cv["candidate_code"])
            left: list[str] = []
            left.extend(textwrap.wrap(cv["contact"], width=30))
            left.append("")
            left.append(cv.get("skills_heading", "Keterampilan"))
            left.extend(textwrap.wrap(cv.get("skills_text", ""), width=30))
            if cv.get("education"):
                left.append("")
                left.append(cv.get("education_heading", "Pendidikan"))
                left.extend(textwrap.wrap(cv["education"], width=30))

            right: list[str] = [cv.get("experience_heading", "Pengalaman Kerja")]
            for b in cv.get("experiences", []):
                wrapped = textwrap.wrap(b, width=42)
                if wrapped:
                    right.append(f"• {wrapped[0]}")
                    right.extend(f"  {cont}" for cont in wrapped[1:])

            y = 754
            for item in left:
                if item:
                    c.drawString(54, y, item)
                y -= 15
            y = 754
            for item in right:
                c.drawString(305, y, item)
                y -= 15
        else:
            y = 780
            for line in _build_lines(cv):
                for wrapped in (textwrap.wrap(line, width=82) or [""]):
                    c.drawString(54, y, wrapped)
                    y -= 15
                    if y < 60:
                        c.showPage()
                        y = 780
        c.save()
        return path

    path = out_dir / f"{cv_id}.docx"
    doc = Document()
    if layout == "docx_header":
        doc.sections[0].header.paragraphs[0].text = cv["contact"]
        doc.add_paragraph(cv["candidate_code"])
    else:
        doc.add_paragraph(cv["candidate_code"])
        doc.add_paragraph(cv["contact"])

    if layout == "docx_table":
        if cv.get("summary"):
            doc.add_paragraph(cv.get("summary_heading", "Ringkasan"))
            doc.add_paragraph(cv["summary"])
        table = doc.add_table(rows=3, cols=2)
        table.cell(0, 0).text = cv.get("experience_heading", "Pengalaman Kerja")
        table.cell(0, 1).text = "\n".join(f"• {b}" for b in cv.get("experiences", []))
        table.cell(1, 0).text = cv.get("education_heading", "Pendidikan")
        table.cell(1, 1).text = cv.get("education", "")
        table.cell(2, 0).text = cv.get("skills_heading", "Keterampilan")
        table.cell(2, 1).text = cv.get("skills_text", "")
    else:
        if cv.get("summary"):
            doc.add_paragraph(cv.get("summary_heading", "Ringkasan"))
            doc.add_paragraph(cv["summary"])
        if cv.get("experiences"):
            doc.add_paragraph(cv.get("experience_heading", "Pengalaman Kerja"))
            for bullet in cv["experiences"]:
                doc.add_paragraph(f"• {bullet}")
        if cv.get("education"):
            doc.add_paragraph(cv.get("education_heading", "Pendidikan"))
            doc.add_paragraph(cv["education"])
        if cv.get("skills_text"):
            doc.add_paragraph(cv.get("skills_heading", "Keterampilan"))
            doc.add_paragraph(cv["skills_text"])

    doc.save(path)
    return path
