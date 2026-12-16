function snapshotMC(version){
 const book=SpreadsheetApp.openById(BOOK_ID),{sheet,start,head}=sheetMC_(book);
 const result={grid:sheet.getRange(start,1,sheet.getLastRow()-start+1,head.length).getDisplayValues(),sid:sheet.getSheetId(),start,imaging:book.getSheetById(1488035205).getDataRange().getDisplayValues(),other:book.getSheetById(427727208).getDataRange().getDisplayValues(),vitals:extraMC_('Жизнени показатели',book)};
 result.version=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(result)));
 return version===result.version?{unchanged:true,version:result.version}:result;
}

