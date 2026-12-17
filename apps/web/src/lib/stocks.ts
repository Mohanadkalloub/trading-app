import { createStockQueries, createStocksApi } from '@ticker/core';
import { API_URL } from './config';

export const stocksApi = createStocksApi(API_URL);
export const { useStocks, useStock, useHistory } = createStockQueries(stocksApi);
