import { createStockQueries, createStocksApi } from '@trading-app/core';
import { backendFetch } from './backend';
import { API_URL } from './config';

export const stocksApi = createStocksApi(API_URL, backendFetch);
export const { useStocks, useStock, useHistory } = createStockQueries(stocksApi);
