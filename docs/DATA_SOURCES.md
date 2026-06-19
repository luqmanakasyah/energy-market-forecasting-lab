# Data-source register

## Energy Market Company — NEMS prices

- Page: https://www.nems.emcsg.com/nems-prices
- Fields used: date, trading period, USEP, demand, solar, TCL.
- Resolution: half-hourly.
- Availability: downloadable CSV archives; the publisher states a five-year rolling period.
- Publication delay: final USEP and demand information is labelled D+6 on the source page.
- Ingestion: yearly archives through the site's documented download action.
- Redistribution: raw archives are cached locally/cloud-side for processing but excluded from Git.

## Energy Market Authority — market definitions

- Market overview: https://www.ema.gov.sg/our-energy-story/energy-market-landscape/electricity
- USEP definition: https://www.ema.gov.sg/resources/faqs/electricity/electricity-prices/what-is-uniform-singapore-energy-price-usep-and-how-is-it-determined-does-ema-regulate-the-usep
- Purpose: authoritative terminology and interpretation; not a pipeline input.

## Temporal convention

EMC dates and periods are interpreted in `Asia/Singapore`. Period 1 begins at 00:00 and period 48 begins at 23:30. Canonical storage includes both local-naive operational time and timezone-aware UTC. The uniqueness key is the interval timestamp.

## Future extensions

Historical weather forecasts—not realised weather—should be added before making weather a production day-ahead feature. Australian NEM data is deliberately deferred until the Singapore implementation and its market conventions are excellent.
