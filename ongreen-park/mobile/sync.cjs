const fs=require('fs');fs.writeFileSync('page.js','export default '+JSON.stringify(fs.readFileSync('index.html','utf8')))
