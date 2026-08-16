#!/usr/bin/env python3
"""Generate a small valid PDF with German text, used to test the PDF RAG pipeline."""
import sys

def esc(s):
    out = []
    for ch in s:
        if ch in '()\\':
            out.append('\\' + ch)
        else:
            out.append(ch)
    return ''.join(out)

def make_pdf(text, out_path):
    objects = []
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    objects.append(b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>")
    page = (
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>"
    )
    objects.append(page)
    stream = ("BT /F1 14 Tf 72 720 Td (" + esc(text) + ") Tj ET").encode("latin-1")
    objects.append(b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")

    buf = b"%PDF-1.4\n"
    offsets = []
    for i, obj in enumerate(objects, start=1):
        offsets.append(len(buf))
        buf += f"{i} 0 obj\n".encode() + obj + b"\nendobj\n"

    xref_pos = len(buf)
    buf += f"xref\n0 {len(objects)+1}\n".encode()
    buf += b"0000000000 65535 f \n"
    for off in offsets:
        buf += f"{off:010d} 00000 n \n".encode()
    buf += (
        f"trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode()
    )
    with open(out_path, "wb") as f:
        f.write(buf)
    print(f"wrote {out_path} ({len(buf)} bytes)")

if __name__ == "__main__":
    text = (
        "Deutsch lernen mit Vocaby. "
        "Der Apfel ist rot. Die Lampe ist schoen. Das Buch ist neu. "
        "Ich trinke Kaffee am Morgen. "
        "Der Bahnhof ist links. Wie viel kostet das Brot? "
        "Fuenf Euro bitte. "
        "German articles: der Tisch, die Lampe, das Buch. "
        "Ich komme aus Indien und lerne jeden Tag Deutsch. "
        "Guten Morgen und Guten Tag sind Begruessungen. "
    )
    make_pdf(text, sys.argv[1] if len(sys.argv) > 1 else "test/fixture.pdf")
