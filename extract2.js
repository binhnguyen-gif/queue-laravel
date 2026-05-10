const fs = require('fs');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

async function extractText() {
    const dataBuffer = new Uint8Array(fs.readFileSync('Laravel queues action.pdf'));
    const doc = await pdfjsLib.getDocument({data: dataBuffer}).promise;
    let fullText = '';
    
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
        const page = await doc.getPage(pageNum);
        const content = await page.getTextContent();
        
        let lastY = -1;
        let text = '';
        
        for (let item of content.items) {
            if (lastY !== item.transform[5] && lastY !== -1) {
                text += '\n';
            }
            text += item.str;
            lastY = item.transform[5];
        }
        
        fullText += `\n\n--- Page ${pageNum} ---\n\n` + text;
    }
    
    fs.writeFileSync('output2.md', fullText);
    console.log("Extraction 2 complete.");
}

extractText().catch(console.error);
