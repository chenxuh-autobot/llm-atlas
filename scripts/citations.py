"""Prepare one titled bibliography entry per document on each detail page."""

import json
import re
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit


def citation_key(url):
    parts = urlsplit(url)
    host, path = parts.netloc.lower(), parts.path.rstrip("/")
    if host in {"arxiv.org", "www.arxiv.org", "export.arxiv.org"}:
        match = re.fullmatch(r"/(?:abs|pdf|html)/(.+)", path)
        if match:
            return "https://arxiv.org/abs/" + match[1].removesuffix(".pdf")
    if host == "github.com" and ".pdf" in path.lower() and "/blob/" in path:
        host, path = "raw.githubusercontent.com", path.replace("/blob/", "/", 1)
    if host == "huggingface.co" and ".pdf" in path.lower():
        path = path.replace("/blob/", "/resolve/", 1)
    query = [(key, value) for key, value in parse_qsl(parts.query)
             if not key.startswith("utm_") and key not in {"download", "alt", "trk"}]
    if host == "huggingface.co" and path.startswith("/api/models/"):
        query = [(key, value) for key, value in query if key != "expand"]
    return urlunsplit((parts.scheme, host, path, urlencode(sorted(query)), ""))


def is_pdf(url):
    path = urlsplit(url).path.lower()
    return path.endswith(".pdf") or (urlsplit(url).hostname == "arxiv.org" and path.startswith("/pdf/"))


def assemble(sources, catalog):
    citations = []
    for source in sources:
        url = source["url"]
        pdf = source.get("pdf") or (url if is_pdf(url) else None)
        keys = {citation_key(link) for link in (url, pdf) if link}
        notes = list(source.get("notes", ()))
        target = pdf or url
        title = catalog.get(citation_key(target), source["title"])
        matches = [citation for citation in citations if citation["keys"] & keys]
        if matches:
            primary, *duplicates = matches
            for citation in duplicates:
                primary["keys"].update(citation["keys"])
                primary["notes"].extend(citation["notes"])
                if citation["pdf"] and not primary["pdf"]:
                    primary.update(url=citation["url"], pdf=citation["pdf"], title=citation["title"])
                citations.remove(citation)
            primary["keys"].update(keys)
            primary["notes"].extend(notes)
            if pdf and (not primary["pdf"] or ("#" in pdf and "#" not in primary["url"])):
                primary.update(url=pdf, pdf=pdf, title=title)
        else:
            citations.append({"keys": keys, "url": target, "pdf": pdf, "title": title, "notes": notes})

    result = []
    for citation in citations:
        version = re.fullmatch(r"https://arxiv\.org/abs/.+v(\d+)", citation_key(citation["url"]))
        notes = ([f"arXiv version {version[1]}"] if version else []) + citation["notes"]
        result.append({"title": citation["title"], "url": citation["url"], "pdf": bool(citation["pdf"]),
                       "notes": list(dict.fromkeys(notes))})
    return result


def add_citations(root, entries, timelines):
    catalog = json.loads((root / "content" / "citation-titles.json").read_text(encoding="utf-8"))
    for entry in entries:
        sources = [
            {**source, "notes": [source["locator"]]}
            for source in entry["sources"]
        ]
        if "model" in entry:
            sources[entry["model"]["source"]]["notes"].append("Total parameter count")
        entry["citations"] = assemble(sources, catalog)

    for track, records in timelines.items():
        for model in records:
            name = model["name"]
            if track == "Agent":
                model["citations"] = assemble([
                    {**model, "notes": [model["dateBasis"]]},
                    {"url": model["repository"], "title": f"{name} on GitHub"}
                ], catalog)
                continue
            title = model.get("reportTitle") if model.get("report") == model["url"] else None
            sources = [{"url": model["url"], "title": title or f"{name} release information",
                        "notes": [model["dateBasis"]]}]
            if "sizeUrl" in model:
                sources.append({"url": model["sizeUrl"], "title": f"{name} specifications",
                                "notes": ["Total parameter count"]})
            if "report" in model or "pdf" in model:
                sources.append({"url": model.get("report") or model["pdf"], "pdf": model.get("pdf"),
                                "title": model.get("reportTitle", f"{name} report"),
                                "notes": ["Technical documentation"]})
            model["citations"] = assemble(sources, catalog)
