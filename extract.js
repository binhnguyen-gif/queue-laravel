const fs = require('fs');
const PDFParser = require("pdf2json");

const pdfParser = new PDFParser(this, 1);

pdfParser.on("pdfParser_dataError", errData => console.error(errData.parserError) );
pdfParser.on("pdfParser_dataReady", pdfData => {
    fs.writeFileSync("output.md", pdfParser.getRawTextContent());
    console.log("Extraction complete.");
});

pdfParser.loadPDF("Laravel queues action.pdf");
