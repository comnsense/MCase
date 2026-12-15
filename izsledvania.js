'use strict';

const SHEET_ID =
    '1e3NcWBTOAD7Ss1rET0ZYIfrqO8aTO37-B5RNR8FcCFI';

const GIDS = {
    lab: '1147732343',
    imaging: '1488035205'
};

const ENDPOINTS = {
    lab: '',
    imaging: ''
};

const sheetUrl = () =>
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit?gid=${GIDS[$('dataset').value]}`;

const dataUrl = () =>
    ENDPOINTS[$('dataset').value] ||
    `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${GIDS[$('dataset').value]}`;
