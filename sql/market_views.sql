CREATE OR REPLACE TABLE market_intervals AS
SELECT
    interval_start_utc,
    interval_start_local,
    CAST(trading_date_local AS DATE) AS trading_date_local,
    CAST(trading_period AS SMALLINT) AS trading_period,
    CAST(usep_sgd_mwh AS DOUBLE) AS usep_sgd_mwh,
    CAST(demand_mw AS DOUBLE) AS demand_mw,
    CAST(solar_mw AS DOUBLE) AS solar_mw,
    CAST(tcl_mw AS DOUBLE) AS tcl_mw
FROM market_data_df
ORDER BY interval_start_local;

CREATE OR REPLACE VIEW daily_market_summary AS
SELECT
    trading_date_local,
    COUNT(*) AS interval_count,
    AVG(demand_mw) AS average_demand_mw,
    MAX(demand_mw) AS peak_demand_mw,
    AVG(usep_sgd_mwh) AS average_usep_sgd_mwh,
    MAX(usep_sgd_mwh) AS peak_usep_sgd_mwh,
    SUM(solar_mw) / 2.0 AS forecast_solar_mwh
FROM market_intervals
GROUP BY trading_date_local
ORDER BY trading_date_local;

CREATE OR REPLACE VIEW same_period_lags AS
SELECT
    interval_start_local,
    trading_period,
    demand_mw,
    usep_sgd_mwh,
    LAG(demand_mw, 48) OVER (ORDER BY interval_start_local) AS demand_lag_1d,
    LAG(demand_mw, 336) OVER (ORDER BY interval_start_local) AS demand_lag_7d,
    LAG(usep_sgd_mwh, 48) OVER (ORDER BY interval_start_local) AS usep_lag_1d,
    LAG(usep_sgd_mwh, 336) OVER (ORDER BY interval_start_local) AS usep_lag_7d
FROM market_intervals;
