import { createStockQueries, createStocksApi } from '@trading-app/core';
import { API_URL } from './config';

export const stocksApi = createStocksApi(API_URL);
export const { useStocks, useStock, useHistory } = createStockQueries(stocksApi);
