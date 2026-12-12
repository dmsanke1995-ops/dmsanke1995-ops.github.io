"""Build the profile site data and role-specific CVs from profile.json.

Usage: python3 build.py   (writes ../site/data.js and ../site/cv/*.docx|pdf)
"""
import json, subprocess, sys
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

HERE = Path(__file__).resolve().parent
SITE = HERE.parent / "site"
CV = SITE / "cv"
P = json.loads((HERE / "profile.json").read_text())
M = P["metrics"]
import re as _re
fill = lambda t: _re.sub(r"\{(\w+)\}", lambda m: str(M.get(m.group(1), m.group(0))), t)

(SITE / "data.js").write_text("window.PROFILE = " + json.dumps(P, ensure_ascii=False, indent=1) + ";\n")

BLUE = RGBColor(0x12, 0x3F, 0x6B)
COPPER = RGBColor(0x7A, 0x4A, 0x26)
GREY = RGBColor(0x4B, 0x5B, 0x68)


def doc_setup():
    d = Document()
    s = d.sections[0]
    s.page_height, s.page_width = Cm(29.7), Cm(21.0)
    s.left_margin = s.right_margin = Cm(1.8)
    s.top_margin = s.bottom_margin = Cm(1.5)
    st = d.styles["Normal"]
    st.font.name = "Calibri"
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Calibri")
    st.font.size = Pt(10)
    st.paragraph_format.space_after = Pt(2)
    st.paragraph_format.line_spacing = 1.08
    return d


def rule(p):
    pPr = p._p.get_or_add_pPr()
    b = OxmlElement("w:pBdr")
    bot = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "6"), ("space", "1"), ("color", "7A4A26")):
        bot.set(qn("w:" + k), v)
    b.append(bot)
    pPr.append(b)


def head(d, text):
    p = d.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(3)
    r = p.add_run(text.upper() if False else text)
    r.bold = True
    r.font.size = Pt(11.5)
    r.font.color.rgb = BLUE
    rule(p)


def para(d, text, italic=False, color=None, size=None):
    p = d.add_paragraph()
    r = p.add_run(text)
    r.italic = italic
    if color:
        r.font.color.rgb = color
    if size:
        r.font.size = Pt(size)
    return p


def bullet(d, text, lead=None):
    p = d.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(1)
    if lead:
        r = p.add_run(lead + ": ")
        r.bold = True
    p.add_run(text)
    return p


def dated(d, when, what, where):
    p = d.add_paragraph()
    p.paragraph_format.tab_stops.add_tab_stop(Cm(3.2))
    r = p.add_run(when + "\t")
    r.bold = True
    r.font.color.rgb = COPPER
    r2 = p.add_run(what)
    r2.bold = True
    if where:
        p.add_run(", " + where)
    p.paragraph_format.left_indent = Cm(3.2)
    p.paragraph_format.first_line_indent = Cm(-3.2)


def header(d, subtitle):
    p = d.add_paragraph()
    r = p.add_run("Dr. " + P["fullName"])
    r.bold = True
    r.font.size = Pt(18)
    r.font.color.rgb = BLUE
    p.paragraph_format.space_after = Pt(0)
    p2 = para(d, subtitle, color=COPPER, size=11)
    p2.runs[0].bold = True
    p2.paragraph_format.space_after = Pt(1)
    para(d, P["position"], color=GREY)
    links = "  |  ".join([P["contact"]["cvEmail"], "ORCID " + P["links"][0]["id"], "Scopus ID " + P["links"][3]["id"], "ResearcherID " + P["links"][4]["id"]])
    para(d, links, color=GREY, size=9.5)
    web = "  |  ".join(l["url"].replace("https://", "").replace("www.", "").rstrip("/") for l in P["links"] if l["url"] and l["label"] in ("Google Scholar", "LinkedIn", "ResearchGate"))
    para(d, web, color=GREY, size=9.5)


def pubs(d, items, note=True):
    for i, p in enumerate(items, 1):
        q = d.add_paragraph()
        q.paragraph_format.left_indent = Cm(0.6)
        q.paragraph_format.first_line_indent = Cm(-0.6)
        q.paragraph_format.space_after = Pt(2)
        q.add_run(f"{i}. ")
        for j, part in enumerate(p["authors"].split("D. M. Sanke")):
            if j:
                rr = q.add_run("D. M. Sanke")
                rr.bold = True
            q.add_run(part)
        q.add_run(f" ({p['year']}). {p['title']}. ")
        rv = q.add_run(p["venue"])
        rv.italic = True
        q.add_run(f" {p['ref']}. doi:{p['doi']}")
    if note:
        para(d, f"Full list of {M['papers']} papers: ORCID {P['links'][0]['id']}. Metrics ({M['source']}, {M['date']}): "
                f"{M['citations']} citations, h-index {M['hIndex']}. # equal contribution.", italic=True, color=GREY, size=9)


def mine(roles=("solo", "first", "cofirst")):
    return [p for p in P["pubs"] if p["role"] in roles]


def pipeline(d):
    for p in P["inProgress"]:
        bullet(d, f"{p['authors']}. {p['title']}. {p['status']}.")


def education(d, thesis=True, exams=True):
    for e in P["education"]:
        extra = f". Thesis: {e['thesis']}" if thesis and e.get("thesis") else ""
        dated(d, e["when"], e["what"], e["where"] + (f" ({e['who']})" if e["who"] else "") + extra)
    if exams and P.get("exams"):
        bullet(d, "CSIR-UGC NET JRF in Chemical Sciences (June and December 2019); GATE in Chemistry (2019); "
                  "MH-SET in Chemical Sciences (January 2018).", "Qualifying examinations")


def awards(d, n=None):
    for a in P["awards"][:n] if n else P["awards"]:
        dated(d, a["year"], a["title"], a["where"])


def skills(d, groups=None):
    for g in P["skills"]:
        if groups and g["group"] not in groups:
            continue
        bullet(d, ", ".join(g["items"]) + ".", g["group"])


def refs(d):
    head(d, "References")
    para(d, "Available on request.")


def cv_faculty(d):
    header(d, "Faculty application CV")
    head(d, "Research profile")
    para(d, fill(P["views"]["faculty"]["pitch"]))
    head(d, "Questions that drive my research")
    for q in P["interests"]["questions"][:2]:
        bullet(d, q)
    head(d, "Proposed research program")
    for a in P["program"]["aims"]:
        bullet(d, a["text"], a["title"])
    head(d, "Education and positions")
    education(d)
    head(d, "Record at a glance")
    para(d, f"{M['papers']} peer-reviewed papers ({M['firstAuthor']} as first or co-first author, {M['soloReviews']} single-author reviews), "
            f"{M['citations']} citations, h-index {M['hIndex']} ({M['source']}, {M['date']}); {M['peerReviews']} independent peer reviews (ACS, Elsevier and other journals).")
    head(d, "Selected publications (first, co-first or single author)")
    pubs(d, mine())
    if P["inProgress"]:
        head(d, "In the pipeline")
        pipeline(d)
    head(d, "Awards and talks")
    awards(d)
    head(d, "Teaching interests")
    for g in P["teaching"]["groups"]:
        bullet(d, ", ".join(g["items"]) + ".", g["title"])
    head(d, "Methods")
    para(d, "CV, LSV, EIS, chronoamperometry, Mott–Schottky and photoelectrochemical testing; XRD, XPS, FESEM, HRTEM, UV-Vis-NIR, photoluminescence, FTIR and TGA. References are available on request.")


def cv_postdoc(d):
    header(d, "Postdoctoral and research scientist CV")
    head(d, "Summary")
    para(d, fill(P["views"]["postdoc"]["pitch"]))
    head(d, "Research experience")
    dated(d, "2025 to now", "Postdoctoral Researcher, Ariel University", "with Dr Tomer Zidki")
    bullet(d, P["arc"][1]["text"])
    dated(d, "2019 to 2024", "PhD researcher, IISER Kolkata", "with Prof. Sanjio S. Zade")
    bullet(d, P["arc"][0]["text"])
    head(d, "Research interests")
    para(d, "; ".join(P["interests"]["areas"]) + ".")
    head(d, "Technical skills")
    skills(d)
    head(d, "Selected publications")
    pubs(d, mine())
    if P["inProgress"]:
        head(d, "In the pipeline")
        pipeline(d)
    head(d, "Education")
    education(d)
    head(d, "Awards and conferences")
    awards(d)
    refs(d)


def cv_editorial(d):
    header(d, "Editorial and publishing CV")
    head(d, "Profile")
    para(d, fill(P["views"]["editorial"]["pitch"]))
    head(d, "Peer review and scholarly writing")
    for s in P["service"]["items"]:
        bullet(d, s["label"] + ".", s["big"])
    para(d, P["service"]["text"])
    head(d, "Subject expertise")
    para(d, "Electrochemistry and electrocatalysis; photoelectrochemistry and photocatalysis; nanomaterials and hybrid "
            "inorganic/organic materials; surface and interface chemistry; hydrogen and H2O2 production; environmental "
            "chemistry and wastewater treatment; organic electronic materials.")
    head(d, "Positions and education")
    education(d)
    head(d, "Selected publications")
    order = [p for p in P["pubs"] if p["role"] == "solo"] + [p for p in P["pubs"] if p["role"] in ("first", "cofirst")][:7]
    pubs(d, order)
    head(d, "Recognition")
    awards(d, 5)
    head(d, "Skills and languages")
    bullet(d, "Microsoft Word, Excel and PowerPoint, OriginPro, ChemDraw, ImageJ, reference and document management.", "Digital")
    bullet(d, P["languages"] + ".", "Languages")
    refs(d)


def cv_industry(d):
    header(d, "Industry R&D CV")
    head(d, "Summary")
    para(d, fill(P["views"]["industry"]["pitch"]))
    head(d, "Core technical skills")
    skills(d)
    head(d, "Application areas")
    for a in P["applied"]:
        bullet(d, a["text"], a["title"])
    head(d, "Experience")
    dated(d, "2025 to now", "Postdoctoral Researcher, Ariel University, Israel", "")
    bullet(d, "Synthesise carbon-supported Ni, Fe and Co oxide and oxysulfide catalysts and Prussian blue analogues; benchmark OER and urea oxidation activity and stability in alkaline media.")
    bullet(d, "Plan experiments, analyse data and report results in manuscripts and talks; work across Israeli and international collaborations.")
    dated(d, "2019 to 2024", "Doctoral Researcher, IISER Kolkata, India", "")
    bullet(d, "Built TiO2, ZnO and BiVO4 photoelectrodes and hybrid heterostructures; improved photocurrent for water, urea and hydrazine oxidation and selective H2O2 production.")
    bullet(d, f"Contributed to {M['papers']} peer-reviewed papers ({M['citations']} citations, {M['source']}, {M['date']}).")
    head(d, "Award")
    awards(d, 1)
    head(d, "Selected publications")
    pubs(d, [p for p in P["pubs"] if p["role"] in ("first", "cofirst") and p["theme"] in ("value", "h2o2", "pec")][:6])
    head(d, "Education")
    education(d)
    head(d, "Languages")
    para(d, P["languages"] + ".")
    refs(d)


BUILDERS = {"faculty": cv_faculty, "postdoc": cv_postdoc, "editorial": cv_editorial, "industry": cv_industry}

for key, fn in BUILDERS.items():
    d = doc_setup()
    fn(d)
    out = CV / f"Sanke_CV_{key}.docx"
    d.save(out)
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", str(CV), str(out)],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=180)
print("built", ", ".join(BUILDERS))
