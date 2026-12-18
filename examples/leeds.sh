curl --fail-with-body --silent --show-error --max-time 315 \
  -H "Authorization: Bearer ${APIFY_TOKEN:?Set APIFY_TOKEN}" \
  -H 'Content-Type: application/json' \
  --data-binary '{"query":"","maxResults":3}' \
  'https://api.apify.com/v2/acts/benthepythondev~leeds-open-data-scraper/run-sync-get-dataset-items?format=json'
