const fs = require('fs');
const path = require('path');

function processDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.tsx')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = false;

            // Pattern: <span className="admin-id-badge">#{something.id}</span>
            const regex = /(<span className="admin-id-badge">#)\{([a-zA-Z0-9_]+)\.id\}(<\/span>)/g;
            
            if (regex.test(content)) {
                content = content.replace(regex, '$1{i + 1}$3');
                fs.writeFileSync(fullPath, content, 'utf8');
                console.log(`Updated: ${fullPath}`);
            }
        }
    }
}

processDir(path.join(__dirname, 'src', 'features'));
