"""Validate the editable entries and build a self-contained GitHub Pages site."""
import json
import math
import os
import re
import shutil
import subprocess
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
from citations import add_citations
from publish import publish
from guides import build_guides

ROOT = Path(__file__).resolve().parents[1]
TRACKS = ("LLM", "VLM", "VLA", "WM", "Agent")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text_fields(obj, fields, context):
    for field in fields:
        require(isinstance(obj.get(field), str) and obj[field].strip(),
                f"{context}: missing text field {field}")


def read_entries():
    entries = {}
    paths = [path for path in (ROOT / "content").glob("*/*.json") if path.parent.name != "timelines"]
    for path in sorted(paths):
        item = json.loads(path.read_text(encoding="utf-8"))
        text_fields(item, ("id", "title", "subtitle", "track", "date", "summary"), path)
        key = item["id"]
        require(re.fullmatch(r"[a-z0-9-]+", key) and path.stem == key and key not in entries,
                f"{path}: duplicate or mismatched id")
        require(item["track"] in TRACKS and path.parent.name == item["track"].lower(),
                f"{path}: track and directory must match")
        date.fromisoformat(item["date"] + "-01")
        require(isinstance(item.get("sections"), list) and item["sections"], f"{path}: sections")
        for section in item["sections"]:
            text_fields(section, ("heading", "body"), path)
            if "formula" in section:
                text_fields(section, ("formula",), path)
        require(isinstance(item.get("sources"), list) and item["sources"], f"{path}: sources")
        for source in item["sources"]:
            links = ("url", "pdf") if "pdf" in source else ("url",)
            text_fields(source, ("title", "locator", *links), path)
            for field in links:
                link = urlsplit(source[field])
                require(link.scheme == "https" and link.netloc, f"{path}: invalid {field}")
        if "releaseHistory" in item:
            history = item["releaseHistory"]
            require(isinstance(history, dict) and history, f"{path}: releaseHistory")
            for generation, releases in history.items():
                require(re.fullmatch(r"\d+\.x", generation) and isinstance(releases, list) and releases,
                        f"{path}: invalid release generation")
                for release in releases:
                    text_fields(release, ("name", "date"), path)
                    require(re.fullmatch(r"\d{4}-\d{2}-\d{2}", release["date"]), f"{path}: invalid release date")
                    date.fromisoformat(release["date"])
                    index = release.get("source")
                    require(type(index) is int and 0 <= index < len(item["sources"]), f"{path}: release source")
                    if "announcement" in release:
                        link = urlsplit(release["announcement"])
                        require(link.scheme == "https" and link.netloc, f"{path}: invalid announcement")
        if "arenaBenchmark" in item:
            benchmark = item["arenaBenchmark"]
            text_fields(benchmark, ("snapshot", "url", "method"), path)
            date.fromisoformat(benchmark["snapshot"])
            names = {release["name"] for group in item["releaseHistory"].values() for release in group}
            require(benchmark["scores"] and benchmark["scores"].keys() <= names, f"{path}: unknown benchmark release")
            benchmark_urls = [benchmark["url"], benchmark["method"]]
            for score in benchmark["scores"].values():
                text_fields(score, ("model",), path)
                lower, rating, upper = (score[field] for field in ("lower", "rating", "upper"))
                require(all(positive_number(value) for value in (lower, rating, upper)) and lower <= rating <= upper,
                        f"{path}: invalid Arena rating or confidence bounds")
                require(type(score["votes"]) is int and score["votes"] > 0, f"{path}: invalid Arena vote count")
                if "date" in score:
                    text_fields(score, ("date", "dateUrl"), path)
                    date.fromisoformat(score["date"])
                    benchmark_urls.append(score["dateUrl"])
            for url in benchmark_urls:
                link = urlsplit(url)
                require(link.scheme == "https" and link.netloc, f"{path}: invalid benchmark source")
        require(isinstance(item.get("prereqs"), list), f"{path}: prereqs")
        if "model" in item:
            model = item["model"]
            text_fields(model, ("name", "note"), path)
            size, source_index = model.get("parametersB"), model.get("source")
            require(type(size) in (float, int) and math.isfinite(size) and size > 0, f"{path}: parametersB")
            require(type(source_index) is int and 0 <= source_index < len(item["sources"]), f"{path}: model source")
        entries[key] = item
    require(entries, "No entries in content/")
    order = {}

    def visit(key, path):
        require(key in entries, f"Unknown prerequisite {key} in {path}")
        require(key not in path, f"Circular prerequisite: {path} -> {key}")
        if key in order:
            return
        for parent in entries[key]["prereqs"]:
            visit(parent, path + [key])
        order[key] = len(order)

    for key in entries:
        visit(key, [])
    return sorted(entries.values(), key=lambda item: (item["date"], order[item["id"]]))


def read_map(entries):
    by_id = {item["id"]: item for item in entries}
    groups = json.loads((ROOT / "content/topics.json").read_text(encoding="utf-8"))
    require(set(groups) == set(TRACKS), "Expected topic groups for every track")
    for track, topics in groups.items():
        covered = set()
        for slug, topic in topics.items():
            text_fields(topic, ("label", "question"), slug)
            ids = topic["entries"]
            require(topic["start"] in ids, f"Invalid starting entry for {slug}")
            require(ids and len(ids) == len(set(ids)), f"Empty or duplicate topic entries in {slug}")
            for key in ids:
                require(key in by_id and by_id[key]["track"] == track, f"Invalid {track}/{slug} entry: {key}")
            covered.update(ids)
        extra = [item["id"] for item in entries if item["track"] == track and item["id"] not in covered]
        if extra:
            topics["other"] = {"label": "More entries", "entries": extra, "start": extra[0]}
    return groups


def read_frameworks(entries):
    items = json.loads((ROOT / "content/frameworks.json").read_text(encoding="utf-8"))
    known = {entry["id"] for entry in entries if entry["track"] == "Agent"}
    ids = set()
    for item in items:
        text_fields(item, ("id", "name", "kind", "organization", "note", "date", "dateBasis",
                           "title", "url", "repository"), "Agent framework")
        key = item["id"]
        require(re.fullmatch(r"[a-z0-9-]+", key) and key not in ids, f"Duplicate or invalid framework: {key}")
        ids.add(key)
        timeline_date(item["date"])
        require("parametersB" not in item, f"Software has no parameter count: {key}")
        require(item.get("entry") is None or item["entry"] in known, f"Unknown Agent entry: {key}")
        require(urlsplit(item["repository"]).netloc == "github.com", f"Missing GitHub project: {key}")
        for field in ("url", "repository", "pdf"):
            if field in item:
                link = urlsplit(item[field])
                require(link.scheme == "https" and link.netloc, f"Invalid {field}: {key}")
    return sorted(items, key=lambda item: (item["date"], item["name"]))


def timeline_date(value):
    require(isinstance(value, str) and re.fullmatch(r"\d{4}-\d{2}(-\d{2})?", value), f"Invalid timeline date {value}")
    date.fromisoformat(value + "-01" if len(value) == 7 else value)
    return value


def positive_number(value):
    return type(value) in (int, float) and math.isfinite(value) and value > 0


def read_timelines(entries):
    selection = json.loads((ROOT / "content/timeline-labs.json").read_text(encoding="utf-8"))
    tracks = [key for key in TRACKS if key != "Agent"]
    require(set(selection) == set(tracks), "Expected a lab selection for each model timeline")
    by_id = {item["id"]: item for item in entries}
    timelines = {track: [] for track in tracks}
    covered = set()
    names = set()
    for path in sorted((ROOT / "content" / "timelines").glob("*.json")):
        for release in json.loads(path.read_text(encoding="utf-8")):
            text_fields(release, ("organization", "family", "date", "url", "dateBasis"), path)
            timeline_date(release["date"])
            for model in release["models"]:
                text_fields(model, ("name",), path)
                record = {key: value for key, value in release.items() if key != "models"}
                record.update(model)
                timeline_date(record["date"])
                for field in ("url", "sizeUrl", "report", "pdf"):
                    if field in record:
                        link = urlsplit(record[field])
                        require(link.scheme == "https" and link.netloc, f"{path}: invalid {field}")
                total = record["parametersB"]
                require(positive_number(total), f"{path}: invalid total for {record['name']}")
                if "representative" in record:
                    require(type(record["representative"]) is bool, f"{path}: representative must be a boolean")
                if "activeB" in record:
                    require(positive_number(record["activeB"]) and positive_number(total) and record["activeB"] <= total,
                            f"{path}: invalid active parameters for {record['name']}")
                entry = record.get("entry")
                require(entry is None or entry in by_id, f"{path}: unknown entry {entry}")
                record_tracks = record.pop("tracks", ["LLM"])
                require(isinstance(record_tracks, list) and record_tracks, f"{path}: missing tracks")
                for track in record_tracks:
                    name = (track, record["name"].casefold())
                    require(track in timelines and name not in names, f"{path}: duplicate or invalid chart record {name}")
                    names.add(name)
                    if entry:
                        covered.add((track, entry))
                    timelines[track].append(record.copy())

    labs = {"bert": "Google", "chinchilla": "Google DeepMind", "palm": "Google", "switch": "Google",
            "transformer": "Google", "clip": "OpenAI", "flamingo": "Google DeepMind", "blip2": "Salesforce",
            "pali": "Google", "paligemma": "Google", "qwen-vl": "Alibaba Qwen", "chameleon": "Meta",
            "idefics2": "Hugging Face", "qwen2-vl": "Alibaba Qwen", "deepseek-vl2": "DeepSeek",
            "qwen3-vl": "Alibaba Qwen", "rt1": "Google", "rt2": "Google DeepMind", "openvla": "Stanford and collaborators",
            "pi0": "Physical Intelligence", "smolvla": "Hugging Face", "gpt2": "OpenAI", "gpt3": "OpenAI", "llama": "Meta",
            "llama3": "Meta", "mla": "DeepSeek", "deepseek-r1": "DeepSeek", "mixtral": "Mistral AI",
            "qwen3": "Alibaba Qwen"}
    for item in entries:
        track, key = item["track"], item["id"]
        model = item.get("model")
        if track in timelines and model and (track, key) not in covered:
            source = item["sources"][model["source"]]
            timelines[track].append({
                "name": model["name"], "organization": labs.get(key, item["title"]), "family": item["title"],
                "date": item["date"], "dateBasis": "Paper date", "parametersB": model["parametersB"],
                "url": item["sources"][0]["url"], "sizeUrl": source.get("pdf", source["url"]),
                "report": item["sources"][0]["url"],
                "note": model["note"], "entry": key, "representative": key == "transformer"
            })
            if "pdf" in item["sources"][0]:
                timelines[track][-1]["pdf"] = item["sources"][0]["pdf"]
            if key == "smolvla":
                timelines[track][-1]["id"] = "smolvla-smolvla"  # Keep the published model URL.
    for track, records in timelines.items():
        ids = set()
        require(set(selection[track]) <= {r["organization"] for r in records}, f"Unknown lab in {track}")
        for record in records:
            record["listed"] = record["organization"] in selection[track] and (
                track != "LLM" or record.get("representative", False))
            identifier = record.get("id") or re.sub(r"[^a-z0-9]+", "-", record["organization"].lower() + "-" + record["name"].lower()).strip("-")
            require(identifier and identifier not in ids, f"{track}: duplicate model ID {identifier}")
            record["id"] = identifier
            ids.add(identifier)
    return {track: sorted(records, key=lambda r: (r["date"], r["organization"], r["name"])) for track, records in timelines.items()}


def repository():
    if os.environ.get("GITHUB_REPOSITORY"):
        return os.environ["GITHUB_REPOSITORY"]
    result = subprocess.run(["git", "remote", "get-url", "origin"], cwd=ROOT,
                            capture_output=True, text=True, check=False)
    match = re.search(r"github\.com[:/]([\w.-]+/[\w.-]+)$", result.stdout.strip())
    return match[1].removesuffix(".git") if match else "chenxuh-autobot/llm-atlas"


if __name__ == "__main__":
    entries = read_entries()
    timelines = read_timelines(entries)
    timelines["Agent"] = read_frameworks(entries)
    add_citations(ROOT, entries, timelines)
    topics = read_map(entries)
    data = {"entries": entries, "topics": topics, "timelines": timelines, "repository": repository(),
            "branch": os.environ.get("GITHUB_REF_NAME", "main")}
    out = ROOT / "dist"
    shutil.copytree(ROOT / "site", out, dirs_exist_ok=True)
    build_guides(ROOT, entries, out)
    (out / "atlas.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    publish(out, data)
    print(f"Built {len(data['entries'])} entries in {out}")
