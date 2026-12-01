#!/usr/bin/env python3
"""Refresh assets/data/youtube.json from the channel's public RSS feed.

Run by .github/workflows/youtube.yml on a schedule. Standard library only.
The feed lists the 15 most recent uploads; links to /shorts/ mark Shorts.
The subscriber count is scraped from the channel page and is optional:
if it can't be read, the previous value is kept.
"""
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path

CHANNEL_ID = "UCU0XSqz_hWLJbmlr7kCmvAg"
HANDLE = "@suat.ozkaya"
MAX_VIDEOS = 3
MAX_SHORTS = 6
OUT = Path(__file__).resolve().parent.parent / "assets" / "data" / "youtube.json"

NS = {
    "a": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
    "media": "http://search.yahoo.com/mrss/",
}
UA = {"User-Agent": "Mozilla/5.0 (compatible; suat.dev-youtube-sync)", "Accept-Language": "en"}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def parse_feed(xml: bytes):
    root = ET.fromstring(xml)
    videos, shorts = [], []
    for entry in root.findall("a:entry", NS):
        vid = entry.findtext("yt:videoId", namespaces=NS)
        link = entry.find("a:link[@rel='alternate']", NS)
        href = link.get("href") if link is not None else f"https://www.youtube.com/watch?v={vid}"
        stats = entry.find("media:group/media:community/media:statistics", NS)
        item = {
            "id": vid,
            "title": entry.findtext("a:title", namespaces=NS),
            "published": entry.findtext("a:published", namespaces=NS),
            "views": int(stats.get("views")) if stats is not None and stats.get("views") else None,
            "url": href,
        }
        if "/shorts/" in href:
            shorts.append(item)
        else:
            videos.append(item)
    return videos[:MAX_VIDEOS], shorts[:MAX_SHORTS]


def subscriber_count():
    try:
        html = fetch(f"https://www.youtube.com/{HANDLE}?hl=en&gl=US").decode("utf-8", "replace")
    except Exception as exc:  # network hiccup: keep the previous value
        print(f"subscriber count unavailable: {exc}", file=sys.stderr)
        return None
    # The channel header's own count. Other "subscriberCountText" values on
    # the page belong to recommended channels, so they are not used.
    m = re.search(r'"metadataParts":\[\{"text":\{"content":"([0-9.,]+[KMB]?) subscribers"', html)
    return m.group(1) if m else None


def main() -> int:
    videos, shorts = parse_feed(fetch(f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"))
    if not videos and not shorts:
        print("feed returned no entries; leaving the data file untouched", file=sys.stderr)
        return 1

    previous = {}
    if OUT.exists():
        previous = json.loads(OUT.read_text(encoding="utf-8"))

    data = {
        "channel": {
            "name": "Suat Özkaya",
            "handle": HANDLE,
            "url": f"https://www.youtube.com/{HANDLE}",
            "subscribers": subscriber_count() or previous.get("channel", {}).get("subscribers"),
        },
        "videos": videos,
        "shorts": shorts,
    }
    # View counts change on every run; rewriting the file for those alone
    # would make each scheduled run a commit. Write only when the set of
    # videos, a title, or the subscriber count changed (views refresh then).
    def signature(d):
        items = [(v.get("id"), v.get("title")) for v in d.get("videos", []) + d.get("shorts", [])]
        return items, d.get("channel", {}).get("subscribers")

    if previous and signature(previous) == signature(data):
        print("no changes")
        return 0
    data["updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(videos)} videos, {len(shorts)} shorts, subscribers={data['channel']['subscribers']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
