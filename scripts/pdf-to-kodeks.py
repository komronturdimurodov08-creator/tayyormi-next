# Bojxona kodeksi PDF'idan (public/docs/bojxona-kodeksi.pdf) barcha moddalarni
# data/bojxona-kodeksi.json ga ajratib oladi. Matn PDF'dan aynan olinadi, hech narsa qo'shilmaydi.
#
# Ishlatish:  pip install pdfplumber
#             python -X utf8 scripts/pdf-to-kodeks.py
#             npx tsx scripts/import-kodeks.ts
import json
import re
import sys

import pdfplumber
from pdfplumber.utils.text import chars_to_textmap

PDF = sys.argv[1] if len(sys.argv) > 1 else "public/docs/bojxona-kodeksi.pdf"
OUT = sys.argv[2] if len(sys.argv) > 2 else "data/bojxona-kodeksi.json"

SUP = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")
SUP_BACK = {v: k for k, v in zip("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")}
HEAD = re.compile(r"^(\d+)([⁰¹²³⁴⁵⁶⁷⁸⁹]*)\s*-modda\.\s*(.*)$")
CHAPTER = re.compile(r"^(\d+-bob\.|[IVXLC]+[⁰¹²³⁴⁵⁶⁷⁸⁹]* bo.lim\.)")
FOOTER = re.compile(r"^\d+\s*/\s*\d+$")


def page_lines(page):
    """Qatorlar: yuqori indeks raqamlari (kichik shrift) «¹» belgisiga aylantirilib, o'z qatoriga qo'shiladi."""
    chars = []
    for c in page.chars:
        c = dict(c)
        if c["size"] < 11 and c["text"].isdigit() and "Italic" not in c["fontname"] and c["top"] < page.height - 60:
            c["text"] = c["text"].translate(SUP)
            c["top"] += 3
            c["bottom"] += 3
        chars.append(c)
    for line in chars_to_textmap(chars, y_tolerance=4).extract_text_lines(return_chars=True):
        main = [c for c in line["chars"] if c["size"] >= 11] or line["chars"]
        yield {
            "text": line["text"].strip(),
            "x0": line["x0"],
            "bold": all("Bold" in c["fontname"] for c in main),
            "italic": all("Italic" in c["fontname"] for c in main),
        }


def main():
    pdf = pdfplumber.open(PDF)
    articles = []
    cur = None
    in_title = False
    in_chapter = False
    last_main = 0
    for page_no, page in enumerate(pdf.pages, start=1):
        for ln in page_lines(page):
            t = ln["text"]
            if not t or FOOTER.match(t) or ln["italic"]:
                continue
            m = HEAD.match(t) if ln["bold"] else None
            if m:
                num, sup = int(m.group(1)), m.group(2)
                # Ehtiyot: yuqori indeks oddiy raqamga qo'shilib qolgan bo'lsa (71 -> 7¹)
                if not sup and num > last_main + 15 and num // 10 == last_main:
                    num, sup = num // 10, str(num % 10).translate(SUP)
                if not sup:
                    last_main = num
                raqam = str(num) + ("-" + "".join(SUP_BACK[s] for s in sup) if sup else "")
                cur = {"raqam": raqam, "sarlavha": m.group(3).strip(), "paras": [], "sahifa": page_no}
                articles.append(cur)
                in_title = True
                in_chapter = False
                continue
            if ln["bold"]:
                if in_title and cur:
                    cur["sarlavha"] += " " + t
                    continue
                if CHAPTER.match(t):
                    in_chapter = True  # bo'lim/bob sarlavhasi — modda matniga kirmaydi
                if in_chapter:
                    continue
                # aks holda: matn ichidagi qalin atama (masalan, 15-moddadagi ta'riflar)
            in_title = False
            in_chapter = False
            if cur is None:
                continue
            if ln["x0"] > 70 or not cur["paras"]:
                cur["paras"].append(t)  # xatboshi chekinishi — yangi qism
            elif cur["paras"][-1].endswith("-"):
                cur["paras"][-1] += t
            else:
                cur["paras"][-1] += " " + t

    out = {
        "hujjat": "O'zbekiston Respublikasining Bojxona kodeksi",
        "manba_url": "/docs/bojxona-kodeksi.pdf",
        "moddalar": [
            {"raqam": a["raqam"], "sarlavha": a["sarlavha"], "matn": "\n".join(a["paras"]), "sahifa": a["sahifa"]}
            for a in articles
            if a["paras"]
        ],
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(len(out["moddalar"]), "ta modda ->", OUT)


if __name__ == "__main__":
    main()
