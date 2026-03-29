const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = dir + '/' + file;
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if (file.endsWith('.js') || file.endsWith('.jsx')) results.push(file);
    }
  });
  return results;
}

const targetUrl = 'https://vendra-io.onrender.com';
const replacement = "`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}$1`";

const files = walk(path.join(__dirname, 'src'));
let count = 0;
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  if (content.includes(targetUrl)) {
    // Matches string literals with single or double quotes
    const regex = /['"]https:\/\/vendra-io\.onrender\.com([^'"]*)['"]/g;
    content = content.replace(regex, replacement);
    
    // Matches template literals (backticks)
    const regexBackticks = /`https:\/\/vendra-io\.onrender\.com([^`]*)`/g;
content = content.replace(regexBackticks, replacement);

fs.writeFileSync(file, content, 'utf8');
count++;
console.log('Updated', file);
  }
});
console.log(`Replaced URLs in ${count} files.`);
