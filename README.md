# Leeds open data explorer for Data Mill North

Find out why a dataset matched a query before you put it in a council report or data pipeline. This offline explorer maps 16 JSON fields from the [Leeds Open Data Scraper on Apify](https://apify.com/benthepythondev/leeds-open-data-scraper) to their sources. It generates JSON input, Python and curl from the same settings.

[Download the explorer](https://github.com/benthepythondev00/leeds-open-data-explorer/raw/refs/heads/main/index.html) and open the saved HTML file in a browser. If the browser displays source text, save it as `index.html`. The tool runs locally with no account, token or network requests.

![The Leeds open data explorer shows council datasets beside the field map for local election results](explorer.png)

## Try a filter that the exported row cannot explain

1. Set **Max results** to 1 and type **Northing**. The first two sample records drop out. Litter bin locations matches because its source notes mention Easting and Northing.
2. Open **description** in the field map. Its value is null. The Actor takes that field from the first group’s description. The searchable dataset notes are separate and do not appear in the export.
3. Choose **Save row JSON** to keep the selected record. Use **Schemas** to compare the live build’s input, output and dataset definitions with the local row profile.

The three samples illustrate filter behaviour. A live response can include other councils and a different order. The Actor requests `rows=maxResults` from the source, searches the returned names, titles, notes, descriptions and IDs, then caps the matches at 1 to 1,000. It ignores case. If the response contains no matches, the run fails. The offline preview accepts plain text. Use literal characters instead of HTML entities.

## Run the API sample

For a browser run, copy the JSON into the Actor’s input editor on Apify. For Python, download the repository ZIP from **Code**, extract it and open its directory. Python 3.11 needs no additional packages. Preview the URL and body offline with

```sh
python3 examples/leeds.py
```

For a live call, set `APIFY_TOKEN` in your local environment using [Apify’s API tokens](https://console.apify.com/settings/integrations). Keep it out of the HTML, source files and shared logs. Pick one command. Each starts a separate metered run.

```sh
python3 examples/leeds.py --live
```

```sh
bash examples/leeds.sh
```

The Python sample writes a local `.leeds-first-use.json` in the working directory on its first successful nonempty Leeds response. It saves only the UTC time and row count. The receipt stays on your device. Check Apify Console after a timeout before retrying to avoid duplicate runs.

## Questions about the data

**Does the API return individual election results or bin coordinates?** It returns one catalogue record per dataset. The `url` points to the first resource. Download that file separately to read its contents. Check its licence first.

**How do I keep only Leeds datasets?** Filter the exported `organization_title` for `Leeds City Council`. A text query does not search that field. The spending example comes from Sheffield City Council.

**What does it cost?** The explorer is free. Apify lists the Actor as [pay per usage](https://apify.com/benthepythondev/leeds-open-data-scraper/pricing). Live runs consume platform resources. Check your plan before running a large query.

## Evidence and reuse

The [catalogue sample](examples/catalogue.json) and [search fields](examples/search.json) come from the [Data Mill North catalogue API](https://datamillnorth.org/api/3/action/package_search?rows=3), captured on 18 December 2026 using the Actor parser locally. The first three entries cover local election results, council spending and litter bin locations. The [build snapshot](schema/snapshot.json) identifies Apify build 1.0.2. The [row profile](schema/row.json) describes the parser’s output. The official dataset schema specifies a view.

Contains public sector information from Leeds City Council and Sheffield City Council licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). This independent tool has no council affiliation. The code uses the [MIT licence](LICENSE) and IBM Plex uses the [SIL Open Font License](OFL.txt).

Rebuild and test with Python 3.11, Node.js 20 or later and Bash.

```sh
python3 build.py
python3 -m unittest discover -s tests
node --test tests/request.test.cjs
```
