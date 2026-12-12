"""Refresh profile.json from OpenAlex: new papers and book chapters, citation counts and metrics.

Usage: python3 refresh.py   (then run build.py to rebuild data.js and the CVs)
Runs weekly in the GitHub Actions workflow. Uses only the Python standard library.
"""
import json, re, sys, datetime, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
PATH = HERE / "profile.json"
P = json.loads(PATH.read_text())
AID = P["live"]["openalexAuthor"]
API = "https://api.openalex.org"
KEEP = {"article", "review", "book-chapter", "book"}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "research-profile-refresh"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


def norm_doi(d):
    return (d or "").lower().replace("https://doi.org/", "").strip()


def guess_theme(title, typ):
    t = title.lower()
    if typ == "review" or "review" in t:
        return "review"
    if "urea" in t or "hydrazine" in t:
        return "value"
    if "peroxide" in t or "h2o2" in t:
        return "h2o2"
    if "transistor" in t or "organic electronic" in t or "flexible electronic" in t:
        return "organic"
    if "water oxidation" in t or "photoanode" in t or "photoelectrochemical" in t:
        return "pec"
    return "echem"


def role_of(work):
    auths = work.get("authorships", [])
    if len(auths) == 1:
        return "solo"
    for a in auths:
        if (a.get("author") or {}).get("id", "").endswith(AID):
            return "first" if a.get("author_position") == "first" else "co"
    return "co"


def short_authors(work):
    names = [(a.get("author") or {}).get("display_name", "") for a in work.get("authorships", [])]
    return ", ".join(names[:6]) + (" et al." if len(names) > 6 else "")


def ref_of(work):
    b = work.get("biblio") or {}
    bits = [str(work.get("publication_year", ""))]
    if b.get("volume"):
        bits.append(b["volume"])
    if b.get("first_page"):
        bits.append(b["first_page"] + ("–" + b["last_page"] if b.get("last_page") and b["last_page"] != b["first_page"] else ""))
    return ", ".join(bits)


def key(title):
    return re.sub(r"[^a-z0-9]", "", title.lower())[:50]


def main():
    author = get(f"{API}/authors/{AID}")
    works = get(f"{API}/works?filter=author.id:{AID}&per-page=200&sort=publication_date:desc")["results"]
    pubs = P["pubs"]
    by_doi = {norm_doi(p["doi"]): p for p in pubs}
    known_titles = {key(p["title"]) for p in pubs}
    added = []
    for w in works:
        if w.get("type") not in KEEP or w.get("is_retracted"):
            continue
        doi = norm_doi(w.get("doi"))
        if doi in by_doi:
            by_doi[doi]["cites"] = w.get("cited_by_count", by_doi[doi]["cites"])
            continue
        if not doi or key(w.get("title") or "") in known_titles:
            continue
        src = ((w.get("primary_location") or {}).get("source") or {}).get("display_name", "")
        p = {"n": max(x["n"] for x in pubs) + 1, "year": w.get("publication_year"), "authors": short_authors(w),
             "title": w.get("title") or w.get("display_name"), "venue": src, "ref": ref_of(w), "doi": doi,
             "cites": w.get("cited_by_count", 0), "theme": guess_theme(w.get("title") or "", w.get("type")),
             "role": role_of(w), "type": {"review": "Review", "book-chapter": "Book chapter", "book": "Book"}.get(w["type"], "Article")}
        pubs.append(p)
        added.append(p)
        known_titles.add(key(p["title"]))
    pubs.sort(key=lambda x: (-(x["year"] or 0), -x["n"]))

    # A pipeline item that has now been published drops out of "In the pipeline".
    pub_keys = [key(p["title"]) for p in pubs]
    P["inProgress"] = [i for i in P["inProgress"] if not any(key(i["title"])[:40] in k for k in pub_keys)]

    M = P["metrics"]
    st = author.get("summary_stats") or {}
    M["citations"] = author.get("cited_by_count", M["citations"])
    M["hIndex"] = st.get("h_index", M["hIndex"])
    M["i10"] = st.get("i10_index", M["i10"])
    years = sorted((c["year"], c["cited_by_count"]) for c in author.get("counts_by_year", []) if c["year"] >= 2021)
    if years:
        M["citationsByYear"] = [list(y) for y in years]
    papers = [p for p in pubs if p.get("type") not in ("Book chapter", "Book")]
    M["papers"] = len(papers)
    M["chapters"] = len(pubs) - len(papers)
    M["firstAuthor"] = sum(p["role"] in ("solo", "first", "cofirst") for p in papers)
    M["soloReviews"] = sum(p["role"] == "solo" and p.get("type") == "Review" for p in pubs)
    M["journals"] = len({p["venue"].lower() for p in pubs if p.get("type") not in ("Book chapter", "Book")})
    M["date"] = datetime.date.today().strftime("%-d %b %Y")
    PATH.write_text(json.dumps(P, ensure_ascii=False, indent=2) + "\n")
    print(f"{len(added)} new works; citations {M['citations']}, h-index {M['hIndex']}, papers {M['papers']}")
    for p in added:
        print("  +", p["year"], p["title"][:90])


if __name__ == "__main__":
    try:
        main()
    except Exception as e:  # keep the last good data if OpenAlex is unreachable
        print("refresh skipped:", e, file=sys.stderr)
