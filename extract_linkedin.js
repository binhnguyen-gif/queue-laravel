const fs = require('fs');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

async function extractText() {
    const dataBuffer = new Uint8Array(fs.readFileSync('Linkedin_Posts_2024_Blue.pdf'));
    const doc = await pdfjsLib.getDocument({data: dataBuffer}).promise;
    let fullText = '';
    
    console.log(`Extracting ${doc.numPages} pages...`);
    
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
        const page = await doc.getPage(pageNum);
        const content = await page.getTextContent();
        
        let lastY = -1;
        let text = '';
        
        for (let item of content.items) {
            if (Math.abs(lastY - item.transform[5]) > 2 && lastY !== -1) {
                text += '\n';
            }
            text += item.str;
            lastY = item.transform[5];
        }
        
        fullText += `\n\n--- Page ${pageNum} ---\n\n` + text;
        if (pageNum % 10 === 0) console.log(`Page ${pageNum} done.`);
    }
    
    fs.writeFileSync('Linkedin_Posts_2024_Blue_Translated/linkedin_source.md', fullText);
    console.log("Extraction complete.");
}

extractText().catch(console.error);
