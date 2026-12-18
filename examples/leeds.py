"""Preview offline by default. --live starts a metered Apify run."""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

URL = "https://api.apify.com/v2/acts/benthepythondev~leeds-open-data-scraper/run-sync-get-dataset-items?format=json"
BODY = "{\"query\":\"\",\"maxResults\":3}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    if not parser.parse_args().live:
        print(json.dumps({"url": URL, "input": json.loads(BODY)}, indent=2))
        return
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        sys.exit("Set APIFY_TOKEN in your environment before using --live.")
    request = Request(URL, data=BODY.encode(), headers={
        "Authorization": "Bearer " + token, "Content-Type": "application/json"})
    try:
        with urlopen(request, timeout=315) as response:
            rows = json.load(response)
    except HTTPError as exc:
        sys.exit(f"Apify HTTP {exc.code}. Check the run in Console before retrying.")
    except (TimeoutError, URLError, ValueError):
        sys.exit("No usable response. Check the run in Console before retrying.")
    if not isinstance(rows, list) or not 1 <= len(rows) <= json.loads(BODY)["maxResults"] or not all(
        isinstance(row, dict) and row.get("source") == "Leeds Open Data"
        and row.get("id") and row.get("title") for row in rows
    ):
        sys.exit("Expected Leeds catalogue rows. Check the query and run log.")
    try:
        with Path(".leeds-first-use.json").open("x", encoding="utf-8") as file:
            json.dump({"first_success_utc": datetime.now(timezone.utc).isoformat(),
                       "row_count": len(rows)}, file)
    except FileExistsError:
        pass
    except OSError:
        print("Could not save the local first-use receipt.", file=sys.stderr)
    print(json.dumps(rows, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
