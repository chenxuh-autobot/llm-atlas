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

ROOT = Path(__file__).resolve().parents[1]
TRACKS = ("LLM", "VLM", "VLA", "Agent")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def text_fields(obj, fields, context):
    for field in fields:
        require(isinstance(obj.get(field), str) and obj[field].strip(),
                f"{context}: missing text field {field}")


def read_entries():
    entries = {}
    for path in sorted((ROOT / "content").glob("*/*.json")):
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


def repository():
    if os.environ.get("GITHUB_REPOSITORY"):
        return os.environ["GITHUB_REPOSITORY"]
    result = subprocess.run(["git", "remote", "get-url", "origin"], cwd=ROOT,
                            capture_output=True, text=True, check=False)
    match = re.search(r"github\.com[:/]([\w.-]+/[\w.-]+)$", result.stdout.strip())
    return match[1].removesuffix(".git") if match else "chenxuh-autobot/llm-atlas"


if __name__ == "__main__":
    data = {"entries": read_entries(), "repository": repository(),
            "branch": os.environ.get("GITHUB_REF_NAME", "main")}
    out = ROOT / "dist"
    shutil.copytree(ROOT / "site", out, dirs_exist_ok=True)
    (out / "atlas.json").write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    print(f"Built {len(data['entries'])} entries in {out}")
