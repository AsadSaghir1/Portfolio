"""Publishes the next due post from ig/queue.json with the official Instagram API.

Needs the IG_TOKEN environment variable. With --check it only validates the queue.
"""
import datetime as dt
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).parent
QUEUE = ROOT / "queue.json"
API = "https://graph.instagram.com"
MEDIA_URL = "https://asadsaghir1.github.io/Portfolio/ig"


def call(method, path, **params):
    params["access_token"] = os.environ["IG_TOKEN"]
    data = urllib.parse.urlencode(params)
    if method == "GET":
        request = urllib.request.Request(f"{API}/{path}?{data}")
    else:
        request = urllib.request.Request(f"{API}/{path}", data=data.encode(), method=method)
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        # The response body never contains the token; the request URL does, so it is not printed.
        raise SystemExit(f"Instagram refused {method} {path}: {error.code} {error.read().decode()}") from None


def wait_ready(container):
    for _ in range(30):
        status = call("GET", container, fields="status_code")["status_code"]
        if status == "FINISHED":
            return
        if status in ("ERROR", "EXPIRED"):
            raise SystemExit(f"Container {container} ended as {status}")
        time.sleep(5)
    raise SystemExit(f"Container {container} was not ready in time")


def create(account, post):
    urls = [f"{MEDIA_URL}/{post['folder']}/{i:02d}.jpg" for i in range(1, len(post["alt"]) + 1)]
    if len(urls) == 1:
        return call("POST", f"{account}/media", image_url=urls[0], alt_text=post["alt"][0], caption=post["caption"])["id"]
    children = [
        call("POST", f"{account}/media", image_url=url, alt_text=alt, is_carousel_item="true")["id"]
        for url, alt in zip(urls, post["alt"])
    ]
    for child in children:
        wait_ready(child)
    return call("POST", f"{account}/media", media_type="CAROUSEL", children=",".join(children), caption=post["caption"])["id"]


def check(queue):
    for post in queue:
        slides = sorted((ROOT / post["folder"]).glob("*.jpg"))
        assert 1 <= len(slides) <= 10, f"{post['folder']}: {len(slides)} slides"
        assert len(post["alt"]) == len(slides), f"{post['folder']}: one alt text per slide"
        assert len(post["caption"]) <= 2200, f"{post['folder']}: caption too long"
        assert dt.datetime.fromisoformat(post["at"]).tzinfo, f"{post['folder']}: time zone missing"


def main():
    queue = json.loads(QUEUE.read_text())
    check(queue)
    if "--check" in sys.argv:
        return print(f"{len(queue)} posts are valid")
    if not os.environ.get("IG_TOKEN"):
        return print("IG_TOKEN is not set yet, nothing to do")

    now = dt.datetime.now(dt.timezone.utc)
    due = [p for p in queue if not p.get("posted") and dt.datetime.fromisoformat(p["at"]) <= now]
    if not due:
        return print("Nothing is due")
    post = min(due, key=lambda p: dt.datetime.fromisoformat(p["at"]))

    account = call("GET", "me", fields="user_id,username")
    # An earlier run may have published and then failed to save the queue.
    recent = call("GET", "me/media", fields="id,caption,permalink", limit=25)["data"]
    media = next((m for m in recent if (m.get("caption") or "").strip() == post["caption"].strip()), None)
    if media is None:
        container = create(account["user_id"], post)
        wait_ready(container)
        published = call("POST", f"{account['user_id']}/media_publish", creation_id=container)["id"]
        media = call("GET", published, fields="id,permalink")
    post["posted"] = media["permalink"]
    QUEUE.write_text(json.dumps(queue, indent=2, ensure_ascii=False) + "\n")
    print(f"Published {post['folder']}: {media['permalink']}")


if __name__ == "__main__":
    main()
